// CN-04 + CN-05: localStorage, Export/Import
const KEY = 'k2026-progress';
// Đối tượng ánh xạ (mã → dữ liệu): KHÔNG nhận mảng. Mảng gán thuộc tính theo mã sẽ mất khi JSON.stringify.
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);
// Số nguyên thật (hoặc chuỗi chữ số): KHÔNG nhận true/false (vì +true === 1) hay chuỗi rỗng
const isIntLike = v => (typeof v === 'number' && Number.isInteger(v)) || (typeof v === 'string' && /^\s*\d+\s*$/.test(v));
// Học kỳ hợp lệ: số nguyên 1–MAX_SEM hoặc học kỳ hè (.5 sau học kỳ chẵn), dạng số hoặc chuỗi chữ số
const isSemLike = v => ((typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && /^\s*\d+(\.5)?\s*$/.test(v))) && validSem(+v);
const Store = {
  notes: [],   // ghi chú của lần chuẩn hóa gần nhất (mục bị đổi / bị bỏ) — hiện cho người dùng sau khi nhập file
  fresh: () => ({ version: VERSION, totalCredits: TOTAL_TC, major: 'Trí tuệ nhân tạo', theme: 'light', courses: {}, extras: {}, schedule: [], added: [], planSem: {}, planExcluded: [], scenarios: [], semCount: MIN_SEM, savedAt: null }),
  // Chuẩn hóa dữ liệu đọc từ localStorage / file nhập: bổ sung trường mới, đổi mã cũ, loại bỏ mục sai để không làm sập giao diện
  fix(s) {
    const notes = this.notes = [];
    // courses phải là đối tượng { mã: bản ghi }, mỗi bản ghi cũng là đối tượng; mục sai kiểu bị bỏ
    const courses = isMap(s.courses) ? s.courses : {};
    const badRec = Object.keys(courses).filter(id => !isMap(courses[id]));
    if (badRec.length) notes.push(`Bỏ ${badRec.length} bản ghi học phần sai cấu trúc (${badRec.slice(0, 3).join(', ')}${badRec.length > 3 ? ', …' : ''})`);
    s.courses = Object.fromEntries(Object.entries(courses).filter(([, r]) => isMap(r)));
    s.extras = isMap(s.extras) ? s.extras : {};
    s.planSem = isMap(s.planSem) ? s.planSem : {};
    s.planExcluded = Array.isArray(s.planExcluded) ? s.planExcluded : [];
    s.scenarios = Array.isArray(s.scenarios) ? s.scenarios : [];
    Object.entries(ID_ALIAS).forEach(([o, n]) => { if (s.courses[o] && !s.courses[n]) s.courses[n] = s.courses[o]; delete s.courses[o]; });
    const base = new Set(COURSES.map(c => c.id)), seen = new Set();
    s.added = (Array.isArray(s.added) ? s.added : []).filter(a => {
      const ok = isMap(a) && CATALOG[a.id] && typeof a.sem === 'number' && validSem(a.sem) &&!base.has(a.id) && !seen.has(a.id);
      if (!ok) return false;
      // Học phần phải thuộc đúng nhóm: nhóm sai → chuyển về nhóm trong danh mục chứa học phần đó (để tính đúng khối)
      if (!GROUPS[a.group] || !GROUPS[a.group].ids.includes(a.id)) {
        const g = Object.keys(GROUPS).find(k => GROUPS[k].ids.includes(a.id));
        if (!g) return false;
        notes.push(`${a.id}: nhóm "${a.group}" không chứa học phần này → chuyển về nhóm ${GROUPS[g].code}`);
        a.group = g;
      }
      seen.add(a.id); return true;
    });
    s.planSem = Object.fromEntries(Object.entries(s.planSem).map(([id, sem]) => [ID_ALIAS[id] || id, sem])
      .filter(([id, sem]) => base.has(id) && typeof sem === 'number' && validSem(sem)));
    const validPlanCourses = new Set([...base, ...s.added.map(a => a.id)]);
    s.planExcluded = [...new Set(s.planExcluded.map(id => ID_ALIAS[id] || id).filter(id => validPlanCourses.has(id)))];
    // Lịch học: bỏ mục sai tiết (tránh tràn giao diện khi sửa tay file JSON), mặc định loại "Lý thuyết"
    // - Cơ sở cũ "Linh Trung" (ngành TTNT nay chỉ học ở Nguyễn Văn Cừ) → chuyển sang Nguyễn Văn Cừ, gắn cờ `migrated`
    //   để giao diện nhắc kiểm tra lại giờ; cơ sở không có trong danh sách → bỏ.
    // - Kiểm tra lại như form nhập (Sched.check): tiết bắt đầu nguyên trong bảng tiết, 1–6 tiết, tiết cuối không vượt bảng tiết.
    // - Mã học phần phải có trong bảng học phần (cố định hoặc đã thêm).
    const OLD_CAMPUS = 'Linh Trung', knownIds = new Set([...base, ...s.added.map(a => a.id)]);
    const isNum = v => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '');
    let migrated = 0, badCampus = 0, badTime = 0, badCourse = 0;
    s.schedule = (Array.isArray(s.schedule) ? s.schedule : []).flatMap(e => {
      if (!isMap(e)) { badTime++; return []; }
      let x = { ...e, course: ID_ALIAS[e.course] || e.course };
      if (!CAMPUS[x.campus]) {
        if (x.campus !== OLD_CAMPUS && x.migrated !== OLD_CAMPUS) { badCampus++; return []; }
        x = { ...x, campus: Object.keys(CAMPUS)[0], migrated: OLD_CAMPUS };
      }
      if (!(Number.isInteger(+x.day) && DAYS[+x.day] !== undefined && [x.start, x.len, x.day].every(isNum) && Sched.check(+x.start, +x.len, x.campus) === '')) { badTime++; return []; }
      if (!knownIds.has(x.course)) { badCourse++; return []; }
      if (e.campus === OLD_CAMPUS) migrated++;   // chỉ đếm buổi được giữ lại sau khi chuyển
      return [{ ...x, day: +x.day, start: +x.start, len: +x.len, type: CLASS_TYPES[x.type] ? x.type : 'lt' }];
    });
    if (migrated) notes.push(`${migrated} buổi học ở cơ sở Linh Trung được chuyển sang Nguyễn Văn Cừ — kiểm tra lại giờ học`);
    if (badCampus) notes.push(`Bỏ ${badCampus} buổi học có cơ sở không hợp lệ`);
    if (badTime) notes.push(`Bỏ ${badTime} buổi học có thứ / tiết không hợp lệ`);
    if (badCourse) notes.push(`Bỏ ${badCourse} buổi học của học phần không có trong bảng`);
    // Điều kiện phụ: chỉ nhận true/false. Chuỗi "true"/"false" được chuyển và báo; giá trị khác → chưa đạt (không dùng
    // "tính đúng/sai" của chuỗi bất kỳ để công nhận hoàn thành). Khóa lạ bị bỏ.
    const EXTRA_KEYS = [...EXTRAS.map(e => e[0]), 'gdtc'];
    let badExtra = 0;
    s.extras = Object.fromEntries(Object.entries(s.extras).filter(([k]) => EXTRA_KEYS.includes(k)).map(([k, v]) => {
      if (typeof v === 'boolean') return [k, v];
      badExtra++; return [k, v === 'true'];
    }));
    if (badExtra) notes.push(`${badExtra} điều kiện phụ không ở dạng true/false đã được chuẩn hóa (chỉ chuỗi "true" được coi là đạt)`);
    // Chứng chỉ ngoại ngữ: chỉ giữ khi đúng loại và đủ ô hợp lệ; kết quả Đạt / Chưa đạt luôn tính lại từ điểm
    if (s.lang !== undefined) {
      const c = isMap(s.lang) && LANG_CERTS[s.lang.cert];
      // Bản trước lưu thẳng ngày hết hạn (exp) → đổi ngược ra ngày cấp
      if (c && !s.lang.date && c.years && Lang.validDate(s.lang.exp)) { const d = Lang.addYears(s.lang.exp, -c.years); if (!Lang.isFuture(d)) s.lang.date = d; }
      if (c && s.lang.date && (!Lang.validDate(s.lang.date) || Lang.isFuture(s.lang.date))) { notes.push('Bỏ ngày cấp chứng chỉ ngoại ngữ không hợp lệ'); delete s.lang.date; }
      const chk = c ? Lang.check(s.lang) : {};
      if (chk.done || chk.noDate) {
        const clean = { cert: s.lang.cert }; c.fields.forEach(f => { clean[f.k] = +s.lang[f.k]; });
        if (s.lang.date) clean.date = s.lang.date;
        s.lang = clean; s.extras.ngoai = Lang.check(clean).ok;
      } else { notes.push('Bỏ chứng chỉ ngoại ngữ không hợp lệ (sai loại hoặc điểm ngoài khoảng)'); delete s.lang; s.extras.ngoai = false; }
    }
    // Dữ liệu cũ chỉ có 1 ô GDTC → coi như đạt cả Thể dục 1 và 2
    if (s.extras.gdtc === true) { s.extras.gdtc1 = s.extras.gdtc1 ?? true; s.extras.gdtc2 = s.extras.gdtc2 ?? true; }
    delete s.extras.gdtc;
    // Lịch sử các lần học (học lại / học cải thiện): chỉ giữ điểm hợp lệ 0–10 và học kỳ hợp lệ
    let dupHist = 0, badHist = 0;
    Object.values(s.courses).forEach(r => {
      if (!r || typeof r !== 'object') return;
      r.history = (Array.isArray(r.history) ? r.history : [])
        .filter(h => (isMap(h) && Grade.valid(h.score) && isSemLike(h.sem)) || (badHist++, false))
        .map(h => ({ score: +h.score, sem: +h.sem, kind: h.kind === 'improve' ? 'improve' : 'retake' }))
        .sort((a, b) => a.sem - b.sem)   // theo thứ tự thời gian → "lần học cuối" đúng
        // Mỗi học kỳ chỉ có 1 lần học của một học phần: bản ghi trùng kỳ → giữ bản ghi sau cùng (tránh cộng trùng TC)
        .filter((h, i, a) => !(i + 1 < a.length && a[i + 1].sem === h.sem) || (dupHist++, false));
      if (!r.history.length) delete r.history;
      // Điểm sai (true, -5, 20…) → bỏ, không ép kiểu hay kẹp. Môn "Đã xong" mất điểm thì không được coi là
      // "đạt không điểm": nếu còn lần học trước → xem như lần học mới chưa có điểm; nếu không → "Chưa học".
      const hadScore = r.score !== null && r.score !== undefined && r.score !== '';
      if (Grade.valid(r.score)) r.score = +r.score;
      else { r.score = null; if (hadScore && r.status === 'done') r.status = r.history ? r.history[r.history.length - 1].kind : ''; }
      // Điểm mục tiêu: chỉ giữ giá trị hợp lệ 0–10
      if (r.target !== undefined && r.target !== null) r.target = Grade.valid(r.target) ? Grade.round1(+r.target) : null;
    });
    if (badHist) notes.push(`Bỏ ${badHist} lần học trước có điểm hoặc học kỳ không hợp lệ`);
    if (dupHist) notes.push(`Bỏ ${dupHist} lần học trùng học kỳ (giữ bản ghi sau cùng)`);
    // Lần học hiện tại phải ở SAU mọi lần học trước. File nhập sai thứ tự → dời lần hiện tại sang kỳ kế tiếp;
    // nếu không còn kỳ để dời (đã ở MAX_SEM) thì bỏ các lần học trước không hợp lệ.
    const curSem = id => { const a = s.added.find(x => x.id === id); if (a) return a.sem; const c = COURSES.find(x => x.id === id); return c ? (s.planSem[id] || c.sem) : null; };
    Object.entries(s.courses).forEach(([id, r]) => {
      if (!r || !r.history) return;
      const cur = curSem(id); if (cur === null) return;
      const last = r.history[r.history.length - 1].sem;
      if (last < cur) return;
      if (last < MAX_SEM) {
        const a = s.added.find(x => x.id === id), next = Math.floor(last) + 1;   // học kỳ chính kế tiếp (kể cả khi lần trước ở học kỳ hè)
        if (a) a.sem = next;
        else if (COURSES.find(x => x.id === id).sem === next) delete s.planSem[id]; else s.planSem[id] = next;
      } else { r.history = r.history.filter(h => h.sem < cur); if (!r.history.length) delete r.history; }
    });
    // Số học kỳ: không nhỏ hơn học kỳ lớn nhất đang có môn
    const used = [...s.added.map(a => a.sem), ...Object.values(s.planSem),
      ...Object.values(s.courses).flatMap(r => (r && r.history || []).map(h => h.sem))].map(Math.floor);   // hè năm k (2k+.5) cần đủ HK2k
    s.semCount = Math.min(MAX_SEM, Math.max(MIN_SEM, Number.isInteger(+s.semCount) ? +s.semCount : MIN_SEM, ...used));
    const knownCourses = new Set([...base, ...Object.keys(CATALOG)]);
    s.scenarios = s.scenarios.filter(x => x && typeof x === 'object' && typeof x.name === 'string')
      .map((x, i) => {
        const assumed = {};
        Object.entries(x.assumed && typeof x.assumed === 'object' ? x.assumed : {}).forEach(([id, score]) => {
          const key = ID_ALIAS[id] || id;
          if (knownCourses.has(key) && Grade.valid(score)) assumed[key] = +score;   // điểm thử sai → bỏ, không ép kiểu hay kẹp
        });
        return {
          id: String(x.id || `scenario-${i + 1}`), name: x.name.trim().slice(0, 48) || `Kịch bản ${i + 1}`,
          target: Number.isFinite(+x.target) ? Math.min(10, Math.max(5, +x.target)) : 7,
          scope: x.scope === 'semester' ? 'semester' : 'graduation',
          sem: isSemLike(x.sem) ? +x.sem : '',
          assumed, savedAt: x.savedAt || null
        };
      });
    return s;
  },
  // Mở ứng dụng: đọc dữ liệu đã lưu. Dữ liệu hỏng hoặc phải chuẩn hóa → giữ bản gốc ở BACKUP_KEY trước khi bị ghi đè,
  // và ghi lại vấn đề (loadIssue / notes) để giao diện báo cho người dùng.
  loadIssue: '',
  BACKUP_KEY: KEY + '-ban-goc',
  load() {
    this.loadIssue = ''; this.notes = [];
    let raw;
    try { raw = localStorage.getItem(KEY); } catch (e) { this.loadIssue = 'Trình duyệt đang chặn bộ nhớ cục bộ: dữ liệu sẽ không được lưu. Hãy tải file .json ở tab Dữ liệu & Cấu hình để sao lưu.'; return this.fresh(); }
    if (raw === null) return this.fresh();
    let s = null; try { s = JSON.parse(raw); } catch (e) {}
    if (!isMap(s) || !isMap(s.courses)) {
      this.keepBackup(raw);
      this.loadIssue = 'Dữ liệu đã lưu bị hỏng nên không đọc được. Bản gốc đã được giữ lại, có thể tải về ở tab Dữ liệu & Cấu hình.';
      return this.fresh();
    }
    const fixed = this.fix(s);
    if (this.notes.length) this.keepBackup(raw);
    return fixed;
  },
  keepBackup(raw) { try { localStorage.setItem(this.BACKUP_KEY, JSON.stringify({ at: new Date().toISOString(), raw })); } catch (e) {} },
  backup() { try { const b = JSON.parse(localStorage.getItem(this.BACKUP_KEY)); return isMap(b) && typeof b.raw === 'string' ? b : null; } catch (e) { return null; } },
  // Trả về true nếu ghi được; false khi bộ nhớ đầy / bị chặn (QuotaExceededError, SecurityError)
  save(state) { state.savedAt = new Date().toISOString(); try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (e) { return false; } },
  export(state) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); a.download = 'student_k2026.json'; a.click(); URL.revokeObjectURL(a.href); },
  saveScenario(state, input) {
    const item = {
      id: input.id || `scenario-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: String(input.name || '').trim().slice(0, 48) || `Kịch bản ${state.scenarios.length + 1}`,
      target: Math.min(10, Math.max(5, Number(input.target) || 7)),
      scope: input.scope === 'semester' ? 'semester' : 'graduation',
      sem: input.sem !== '' && isSemLike(input.sem) ? +input.sem : '',
      assumed: { ...(input.assumed || {}) }, savedAt: new Date().toISOString()
    };
    const i = state.scenarios.findIndex(x => x.id === item.id);
    if (i < 0) state.scenarios.push(item); else state.scenarios[i] = item;
    return item;
  },
  deleteScenario(state, id) { state.scenarios = state.scenarios.filter(x => x.id !== id); },
  // File nhập: đúng phiên bản, courses là đối tượng { mã: bản ghi } (không nhận mảng). Kiểm tra trên bản tạm,
  // dữ liệu hiện tại chỉ bị thay khi file hợp lệ.
  validate(d) { return isMap(d) && d.version === VERSION && isMap(d.courses); },
  size: () => ((localStorage.getItem(KEY) || '').length / 1024).toFixed(1)
};
