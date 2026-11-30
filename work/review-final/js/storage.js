// CN-04 + CN-05: localStorage, Export/Import
const KEY = 'k2026-progress';
const Store = {
  fresh: () => ({ version: VERSION, totalCredits: TOTAL_TC, major: 'Trí tuệ nhân tạo', theme: 'light', courses: {}, extras: {}, schedule: [], added: [], planSem: {}, planExcluded: [], scenarios: [], semCount: MIN_SEM, savedAt: null }),
  // Chuẩn hóa dữ liệu đọc từ localStorage / file nhập: bổ sung trường mới, đổi mã cũ, loại bỏ mục sai để không làm sập giao diện
  fix(s) {
    s.courses = s.courses && typeof s.courses === 'object' ? s.courses : {};
    s.extras = s.extras && typeof s.extras === 'object' ? s.extras : {};
    s.planSem = s.planSem && typeof s.planSem === 'object' ? s.planSem : {};
    s.planExcluded = Array.isArray(s.planExcluded) ? s.planExcluded : [];
    s.scenarios = Array.isArray(s.scenarios) ? s.scenarios : [];
    Object.entries(ID_ALIAS).forEach(([o, n]) => { if (s.courses[o] && !s.courses[n]) s.courses[n] = s.courses[o]; delete s.courses[o]; });
    const base = new Set(COURSES.map(c => c.id)), seen = new Set();
    s.added = (Array.isArray(s.added) ? s.added : []).filter(a => {
      const ok = a && CATALOG[a.id] && GROUPS[a.group] && Number.isInteger(a.sem) && a.sem >= 1 && a.sem <= MAX_SEM && !base.has(a.id) && !seen.has(a.id);
      if (ok) seen.add(a.id); return ok;
    });
    s.planSem = Object.fromEntries(Object.entries(s.planSem).map(([id, sem]) => [ID_ALIAS[id] || id, sem])
      .filter(([id, sem]) => base.has(id) && Number.isInteger(sem) && sem >= 1 && sem <= MAX_SEM));
    const validPlanCourses = new Set([...base, ...s.added.map(a => a.id)]);
    s.planExcluded = [...new Set(s.planExcluded.map(id => ID_ALIAS[id] || id).filter(id => validPlanCourses.has(id)))];
    // Lịch học: bỏ mục sai tiết (tránh tràn giao diện khi sửa tay file JSON), mặc định loại "Lý thuyết"
    s.schedule = (Array.isArray(s.schedule) ? s.schedule : [])
      .map(e => e && !CAMPUS[e.campus] ? { ...e, campus: Object.keys(CAMPUS)[0] } : e)   // cơ sở cũ (Linh Trung) → Nguyễn Văn Cừ
      // Kiểm tra lại như form nhập (Sched.check): tiết bắt đầu nguyên trong bảng tiết, 1–6 tiết, tiết cuối không vượt bảng tiết
      .filter(e => e && CAMPUS[e.campus] && Number.isInteger(+e.day) && DAYS[+e.day] !== undefined
        && [e.start, e.len, e.day].every(v => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')))
        && Sched.check(+e.start, +e.len, e.campus) === '')
      .map(e => ({ ...e, day: +e.day, start: +e.start, len: +e.len, type: CLASS_TYPES[e.type] ? e.type : 'lt', course: ID_ALIAS[e.course] || e.course }));
    // Điều kiện phụ: dữ liệu cũ chỉ có 1 ô GDTC → coi như đạt cả Thể dục 1 và 2
    if (s.extras.gdtc) { s.extras.gdtc1 = s.extras.gdtc1 ?? true; s.extras.gdtc2 = s.extras.gdtc2 ?? true; }
    delete s.extras.gdtc;
    // Lịch sử các lần học (học lại / học cải thiện): chỉ giữ điểm hợp lệ 0–10 và học kỳ hợp lệ
    Object.values(s.courses).forEach(r => {
      if (!r || typeof r !== 'object') return;
      r.history = (Array.isArray(r.history) ? r.history : [])
        .filter(h => h && Grade.valid(h.score) && Number.isInteger(+h.sem) && +h.sem >= 1 && +h.sem <= MAX_SEM)
        .map(h => ({ score: +h.score, sem: +h.sem, kind: h.kind === 'improve' ? 'improve' : 'retake' }))
        .sort((a, b) => a.sem - b.sem);   // theo thứ tự thời gian → "lần học cuối" đúng
      if (!r.history.length) delete r.history;
      // Điểm sai (true, -5, 20…) → bỏ, không ép kiểu hay kẹp. Môn "Đã xong" mất điểm thì không được coi là
      // "đạt không điểm": nếu còn lần học trước → xem như lần học mới chưa có điểm; nếu không → "Chưa học".
      const hadScore = r.score !== null && r.score !== undefined && r.score !== '';
      if (Grade.valid(r.score)) r.score = +r.score;
      else { r.score = null; if (hadScore && r.status === 'done') r.status = r.history ? r.history[r.history.length - 1].kind : ''; }
      // Điểm mục tiêu: chỉ giữ giá trị hợp lệ 0–10
      if (r.target !== undefined && r.target !== null) r.target = Grade.valid(r.target) ? Grade.round1(+r.target) : null;
    });
    // Lần học hiện tại phải ở SAU mọi lần học trước. File nhập sai thứ tự → dời lần hiện tại sang kỳ kế tiếp;
    // nếu không còn kỳ để dời (đã ở MAX_SEM) thì bỏ các lần học trước không hợp lệ.
    const curSem = id => { const a = s.added.find(x => x.id === id); if (a) return a.sem; const c = COURSES.find(x => x.id === id); return c ? (s.planSem[id] || c.sem) : null; };
    Object.entries(s.courses).forEach(([id, r]) => {
      if (!r || !r.history) return;
      const cur = curSem(id); if (cur === null) return;
      const last = r.history[r.history.length - 1].sem;
      if (last < cur) return;
      if (last < MAX_SEM) {
        const a = s.added.find(x => x.id === id);
        if (a) a.sem = last + 1;
        else if (COURSES.find(x => x.id === id).sem === last + 1) delete s.planSem[id]; else s.planSem[id] = last + 1;
      } else { r.history = r.history.filter(h => h.sem < cur); if (!r.history.length) delete r.history; }
    });
    // Số học kỳ: không nhỏ hơn học kỳ lớn nhất đang có môn
    const used = [...s.added.map(a => a.sem), ...Object.values(s.planSem),
      ...Object.values(s.courses).flatMap(r => (r && r.history || []).map(h => h.sem))];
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
          sem: Number.isInteger(+x.sem) && +x.sem >= 1 && +x.sem <= MAX_SEM ? +x.sem : '',
          assumed, savedAt: x.savedAt || null
        };
      });
    return s;
  },
  load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.courses ? this.fix(s) : this.fresh(); } catch (e) { return this.fresh(); } },
  save(state) { state.savedAt = new Date().toISOString(); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} },
  export(state) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); a.download = 'student_k2026.json'; a.click(); URL.revokeObjectURL(a.href); },
  saveScenario(state, input) {
    const item = {
      id: input.id || `scenario-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: String(input.name || '').trim().slice(0, 48) || `Kịch bản ${state.scenarios.length + 1}`,
      target: Math.min(10, Math.max(5, Number(input.target) || 7)),
      scope: input.scope === 'semester' ? 'semester' : 'graduation',
      sem: Number.isInteger(+input.sem) && +input.sem >= 1 && +input.sem <= MAX_SEM ? +input.sem : '',
      assumed: { ...(input.assumed || {}) }, savedAt: new Date().toISOString()
    };
    const i = state.scenarios.findIndex(x => x.id === item.id);
    if (i < 0) state.scenarios.push(item); else state.scenarios[i] = item;
    return item;
  },
  deleteScenario(state, id) { state.scenarios = state.scenarios.filter(x => x.id !== id); },
  validate(d) { return d && typeof d === 'object' && d.version === VERSION && d.courses && typeof d.courses === 'object'; },
  size: () => ((localStorage.getItem(KEY) || '').length / 1024).toFixed(1)
};
