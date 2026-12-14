// CN-02, CN-03, CN-07: quy tắc tính toán (không đụng DOM, không ghi vào state)
const EPS = 1e-9;

// ---- CN-02: điểm chữ theo Quy chế đào tạo (Điều 14–15). Ứng dụng chỉ dùng hệ 10, không dùng hệ 4. ----
// cls: tên lớp CSS của ô điểm chữ (A+ → Ap, B+ → Bp, D+ → Dp)
const SCALE = [
  { min: 9.0, l: 'A+', cls: 'Ap' },
  { min: 8.0, l: 'A',  cls: 'A' },
  { min: 7.0, l: 'B+', cls: 'Bp' },
  { min: 6.0, l: 'B',  cls: 'B' },
  { min: 5.0, l: 'C',  cls: 'C' },
  { min: 4.0, l: 'D+', cls: 'Dp' },
  { min: 3.0, l: 'D',  cls: 'D' },
  { min: 0,   l: 'F',  cls: 'F' }
];
// Quy tắc điểm khi học nhiều lần ('last' | 'max'). QĐ 1175/QĐ-KHTN ngày 24/09/2021, Điều 14:
//   khoản 1a (học lại) và 2a (học cải thiện): "điểm lần học cuối là điểm chính thức của học phần".
//   Điều 15: ĐTB và ĐTBTL tính theo điểm chính thức. → 'last'. Chỉ đổi nếu quy chế áp dụng cho khóa khác.
const SCORE_RULE = 'last';
const PASS = 5.0;                                               // ngưỡng đạt học phần: dưới 5.0 bắt buộc học lại
const Grade = {
  round1: s => Math.round(+s * 10 + EPS) / 10,                 // điểm hệ 10 làm tròn 1 chữ số thập phân
  ceil1: s => Math.ceil(+s * 10 - 1e-6) / 10,                  // làm tròn LÊN (điểm cần đạt)
  band: s => { const v = Grade.round1(s); return SCALE.find(b => v >= b.min) || SCALE[SCALE.length - 1]; },
  letter: s => Grade.band(s).l,
  // Điểm hợp lệ: số (hoặc chuỗi số) trong 0–10; không nhận true/false, chuỗi rỗng, số ngoài thang
  valid: v => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(+v) && +v >= 0 && +v <= 10,
  // Điểm của lần học hiện tại (ô "Điểm hệ 10")
  hasCurrent: r => !!r && Grade.valid(r.score),
  // Mọi lần học theo thứ tự thời gian: các lần trước (history) rồi lần hiện tại.
  scores: r => !r ? [] : [...(Array.isArray(r.history) ? r.history.map(h => h && h.score) : []), r.score].filter(Grade.valid).map(v => Grade.round1(v)),
  // Điểm chính thức của học phần (giữ tên `best` cho các nơi gọi cũ):
  //   SCORE_RULE 'last' → điểm LẦN HỌC CUỐI đã có điểm (QĐ 1175/QĐ-KHTN Điều 14 khoản 1a, 2a)
  //   SCORE_RULE 'max'  → điểm cao nhất các lần học (quy tắc cũ)
  // Lần học mới chưa có điểm → vẫn dùng điểm lần trước.
  best: r => { const a = Grade.scores(r); return !a.length ? null : SCORE_RULE === 'max' ? Math.max(...a) : a[a.length - 1]; },
  hasScore: r => Grade.best(r) !== null,
  // Đạt: có điểm ≥ PASS (5.0), hoặc 'Đã xong' mà không có điểm (miễn / đạt không điểm). Dưới 5.0 = không đạt, phải học lại.
  passed: r => !!r && (Grade.hasScore(r) ? Grade.best(r) >= PASS : r.status === 'done'),
  // Môn tích lũy: đã xong / học lại / học cải thiện và đạt — định nghĩa DUY NHẤT dùng cho TC, ĐTBTL và What-if.
  // Học cải thiện chưa có điểm mới vẫn giữ điểm đạt cũ — kể cả khi lần học mới đang ở trạng thái "Đang học".
  accumulated: r => !!r && (r.status === 'done' || r.status === 'retake' || r.status === 'improve' || (Array.isArray(r.history) && r.history.length > 0)) && Grade.passed(r)
};

// ---- Số học kỳ: mặc định 8, người dùng có thể thêm tới MAX_SEM (học quá 4 năm) ----
const MIN_SEM = 8, MAX_SEM = 12;
const semCount = state => Math.min(MAX_SEM, Math.max(MIN_SEM, Number.isInteger(+state.semCount) ? +state.semCount : MIN_SEM));
// ---- Học kỳ hè: sau mỗi năm học (sau HK2, HK4, HK6, …) có 1 học kỳ hè, KHÔNG bắt buộc ----
// Lưu bằng số .5 (2.5 = hè năm 1, nằm giữa HK2 và HK3) để mọi phép so sánh thứ tự học kỳ vẫn đúng.
const isSummer = s => Number.isFinite(+s) && +s > 0 && (+s * 2) % 4 === 1;
const summerYear = s => (+s - 0.5) / 2;
const validSem = s => Number.isFinite(+s) && (Number.isInteger(+s) ? +s >= 1 && +s <= MAX_SEM : isSummer(s) && +s < MAX_SEM + 1);
const semName = s => isSummer(s) ? `Học kỳ hè năm ${summerYear(s)}` : `Học kỳ ${s}`;
const semShort = s => isSummer(s) ? `HK hè ${summerYear(s)}` : `HK${s}`;
// Mọi học kỳ có thể chọn đến học kỳ chính max (kèm hè sau mỗi học kỳ chẵn)
const termsUpTo = max => Array.from({ length: max }, (_, i) => i + 1).flatMap(k => k % 2 ? [k] : [k, k + 0.5]);
const termList = state => termsUpTo(semCount(state));
// Học kỳ hè "đang dùng": có học phần xếp vào hoặc có lần học trước ở kỳ đó
const semUsed = (state, s) => listCourses(state).some(c => c.sem === s) || Object.values(state.courses || {}).some(r => ((r && r.history) || []).some(h => h.sem === s));
// Danh sách học kỳ dùng để tính toán / hiển thị: các học kỳ chính + học kỳ hè đang dùng
const semList = state => termList(state).filter(s => !isSummer(s) || semUsed(state, s));

// ---- Tìm kiếm tiếng Việt: bỏ dấu, không phân biệt hoa thường ("ti" khớp "Vi tích phân") ----
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
// Gõ không dấu → khớp mọi dấu ("ti" khớp "tí", "tỉ"). Ký tự CÓ dấu phải khớp đúng dấu ("â" không khớp "a" trong "Toán rời rạc").
const low = s => String(s).normalize('NFC').toLowerCase();
const charOk = (h, q) => h === q || (norm(q) === q && norm(h) === q);
const matchQ = (c, q) => {
  const Q = [...low(q).trim()]; if (!Q.length) return true;
  const H = [...low(c.id + ' ' + c.name)];
  for (let i = 0; i + Q.length <= H.length; i++) if (Q.every((ch, j) => charOk(H[i + j], ch))) return true;
  return false;
};

// ---- Học lại / học cải thiện ở học kỳ sau ----
// Môn được hiện để chọn học lại ở các học kỳ SAU học kỳ đang xếp, cho đến khi đạt:
//   • có điểm dưới 5.0 (chưa đạt) → bắt buộc Học lại
//   • đã đánh dấu "Học lại" / "Học cải thiện" → Học lại / Học cải thiện
const Again = {
  kind(r) {
    if (!r) return '';
    if (Grade.hasScore(r) && !Grade.passed(r)) return 'retake';
    if (r.status === 'retake') return Grade.passed(r) ? '' : 'retake';            // học lại đã đạt → thôi hiện
    if (r.status === 'improve') return r.history && r.history.length && Grade.hasCurrent(r) ? '' : 'improve';   // đã có điểm lần cải thiện → thôi hiện
    return '';
  },
  list: (state, sem) => listCourses(state).filter(c => c.sem < sem && Again.kind(state.courses[c.id]))
};

// ---- CN-06: lịch học — giờ tiết, kiểm tra dữ liệu nhập và trùng tiết ----
const MAX_LEN = 6, PERIOD_MIN = 50;
const hm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fmtHM = x => String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0');
const periodCount = campus => CAMPUS[campus] ? CAMPUS[campus].periods.length : 0;
const CLASS_TYPES = { lt: 'Lý thuyết', th: 'Thực hành', bt: 'Bài tập' };
const Sched = {
  // [phút bắt đầu, phút kết thúc] trong ngày, theo bảng giờ từng tiết của cơ sở
  minutes(e) {
    const c = CAMPUS[e.campus], p = c.periods, s = +e.start, n = +e.len;
    if (c.half && c.half[s]) { const a = hm(c.half[s]); return [a, a + n * PERIOD_MIN]; }   // tiết lẻ 3.5 / 8.5: tính liền n × 50 phút
    const i = Math.min(Math.max(1, Math.floor(s) || 1), p.length) - 1, j = Math.min(i + Math.max(1, n || 1) - 1, p.length - 1);
    return [hm(p[i][0]), hm(p[j][1])];
  },
  label(e) { const [a, b] = Sched.minutes(e); return fmtHM(a) + '–' + fmtHM(b); },
  // Trả về thông báo lỗi (chuỗi) hoặc '' nếu hợp lệ
  check(start, len, campus) {
    const c = CAMPUS[campus]; if (!c) return 'Chọn cơ sở.';
    const max = c.periods.length, half = c.half && c.half[start];
    if (!half && (!Number.isInteger(start) || start < 1 || start > max)) return `${campus}: tiết bắt đầu từ 1 đến ${max}${c.half ? ' (hoặc ' + Object.keys(c.half).join(', ') + ')' : ''}.`;
    if (!Number.isInteger(len) || len < 1 || len > MAX_LEN) return `Số tiết phải là số nguyên từ 1 đến ${MAX_LEN}.`;
    if (Math.floor(start) + len - (half ? 0 : 1) > max) return `Tiết ${start} + ${len} tiết vượt quá tiết ${max} của cơ sở ${campus}.`;
    return '';
  },
  // Các lịch trùng giờ với e (cùng thứ, khoảng thời gian giao nhau)
  clashes(list, e, skip = -1) {
    const [a, b] = Sched.minutes(e);
    return list.filter((x, i) => i !== skip && +x.day === +e.day && (() => { const [c, d] = Sched.minutes(x); return a < d && c < b; })());
  },
  clashSet(list) { const s = new Set(); list.forEach((e, i) => { if (Sched.clashes(list, e, i).length) s.add(i); }); return s; }
};

// Danh sách học phần đang hiển thị = học phần cố định (COURSES) + học phần người dùng đã thêm (state.added)
function listCourses(state) {
  const planSem = state.planSem && typeof state.planSem === 'object' ? state.planSem : {};
  const base = COURSES.map(c => ({ ...c, sem: typeof planSem[c.id] === 'number' && validSem(planSem[c.id]) ? planSem[c.id] : c.sem }));
  const extra = (state.added || []).map(a => {
    const c = CATALOG[a.id], g = GROUPS[a.group];
    return c && g ? { ...c, sem: a.sem, block: g.block, group: a.group, added: true } : null;
  }).filter(Boolean);
  return base.concat(extra);
}

// ---- Anh văn 1→2→3→4, Thể dục 1→2: học phần trước phải đang học / đã học, ở học kỳ sớm hơn (bảng SEQ trong catalog.js) ----
const Seq = {
  name: id => CATALOG[id].name,
  next: id => Object.keys(SEQ).find(k => SEQ[k] === id) || '',
  // Học phần trước đã được ghi nhận không gắn học kỳ: Thể dục 1 tick tay, hoặc "Đã xong" không có điểm (miễn)
  exempt(state, id) {
    const k = Object.keys(EXTRA_COURSE).find(x => EXTRA_COURSE[x] === id), r = (state.courses || {})[id];
    return (!!k && (state.extras || {})[k] === true) || (listCourses(state).some(c => c.id === id) && !!r && r.status === 'done' && !Grade.hasScore(r));
  },
  // Đã học hoặc đang học (không còn "Chưa học"), kể cả khi điểm chưa đạt
  studied(state, id) {
    const r = (state.courses || {})[id];
    return Seq.exempt(state, id) || (listCourses(state).some(c => c.id === id) && !!r && (!!r.status || Grade.hasScore(r)));
  },
  // Học kỳ của lần học đầu tiên (kể cả lần học trước khi học lại / cải thiện)
  semOf(c, r) {
    return Math.min(c.sem, ...((r && r.history) || []).map(h => h.sem));
  },
  // Chỉ kiểm thứ tự học kỳ (dùng khi chuyển kỳ); '' = hợp lệ
  order(state, id, sem) {
    const pre = SEQ[id]; if (!pre || Seq.exempt(state, pre)) return '';
    const c = listCourses(state).find(x => x.id === pre); if (!c) return '';
    const at = Seq.semOf(c, state.courses[pre]);
    return at < +sem ? '' : `${Seq.name(id)} phải học sau ${Seq.name(pre)} (${semShort(at)}), chọn học kỳ sau ${semShort(at)}`;
  },
  // Được học id ở học kỳ sem chưa: học phần trước không còn "Chưa học", và ở học kỳ sớm hơn; '' = được
  block(state, id, sem) {
    const pre = SEQ[id]; if (!pre || Seq.exempt(state, pre)) return '';
    if (!Seq.studied(state, pre)) return `Chưa học ${Seq.name(pre)} nên chưa chọn được ${Seq.name(id)}`;
    return Seq.order(state, id, sem);
  },
  // Chuyển id sang sem có làm học phần KẾ TIẾP bị học trước / cùng kỳ không
  blockNext(state, id, sem) {
    const n = Seq.next(id), c = n && listCourses(state).find(x => x.id === n);
    if (!c || Seq.exempt(state, id)) return '';
    const at = Seq.semOf({ sem: +sem }, state.courses[id]);
    return at < c.sem ? '' : `${Seq.name(id)} phải học trước ${Seq.name(n)} (đang ở ${semShort(c.sem)})`;
  }
};

// ---- CN-06: kiểm tra kế hoạch học kỳ ----
// Khối lượng đăng ký mỗi học kỳ: tối thiểu 14 TC, tối đa 25 TC.
// Tính MỌI học phần đã xếp vào học kỳ, kể cả Anh văn, Thể dục (khối điều kiện 'dk').
const PLAN_LIMITS = { minimum: 14, maximum: 25, summer: 12 };   // summer: tối đa của học kỳ hè (không có mức tối thiểu)
const semMax = sem => isSummer(sem) ? PLAN_LIMITS.summer : PLAN_LIMITS.maximum;
const Plan = {
  limits: PLAN_LIMITS,
  // TC của các LẦN HỌC TRƯỚC diễn ra ở học kỳ sem (môn đã chuyển sang kỳ sau để học lại / cải thiện):
  // lần học đó vẫn là tín chỉ đã đăng ký của kỳ sem nên vẫn tính vào khối lượng kỳ đó.
  pastLoad(state, sem) {
    const s = +sem;
    return listCourses(state).reduce((n, c) => n + ((state.courses[c.id] || {}).history || []).filter(h => h.sem === s).length * (+c.tc || 0), 0);
  },
  // Số TC của học kỳ sem = môn đang xếp (gồm cả Anh văn/Thể dục; bỏ môn đã bỏ khỏi kế hoạch và môn skipId) + lần học trước ở kỳ này
  load(state, sem, skipId = '') {
    const excluded = new Set(Array.isArray(state.planExcluded) ? state.planExcluded : []);
    return listCourses(state).filter(c => c.sem === +sem && c.id !== skipId && !excluded.has(c.id)).reduce((n, c) => n + (+c.tc || 0), 0) + Plan.pastLoad(state, sem);
  },
  // Đặt học phần c (đối tượng có tc) vào học kỳ sem có vượt tối đa không → trả về số TC hiện có, hoặc -1 nếu không vượt
  overMax(state, c, sem) {
    if (!c) return -1;
    const now = Plan.load(state, sem, c.id);
    return now + (+c.tc || 0) > semMax(sem) ? now : -1;
  },
  analyze(state) {
    const excluded = new Set(Array.isArray(state.planExcluded) ? state.planExcluded : []);
    const all = listCourses(state), list = all.filter(c => !excluded.has(c.id)), semesters = {};
    for (const sem of semList(state)) {
      const courses = list.filter(c => c.sem === sem);
      const sum = arr => arr.reduce((n, c) => n + (+c.tc || 0), 0);
      // pastCredits: lần học trước ở kỳ này (môn đã chuyển đi học lại / cải thiện) — vẫn tính vào khối lượng kỳ
      const pastCredits = Plan.pastLoad(state, sem), credits = sum(courses) + pastCredits, condCredits = sum(courses.filter(isCond));   // condCredits: phần Anh văn/Thể dục trong đó (chỉ để ghi chú)
      const warnings = [];
      if (credits > semMax(sem)) warnings.push({ level: 'no', text: `Vượt mức tối đa ${semMax(sem)} TC/${isSummer(sem) ? 'học kỳ hè' : 'học kỳ'} (${credits} TC đã xếp).` });
      else if (credits > 0 && credits < PLAN_LIMITS.minimum && !isSummer(sem)) warnings.push(   // học kỳ hè không có mức tối thiểu
{ level: 'wn', text: `Dưới mức tối thiểu ${PLAN_LIMITS.minimum} TC/học kỳ (${credits} TC đã xếp) – trừ học kỳ cuối khóa hoặc khi được phép đăng ký ít hơn.` });
      courses.forEach(course => {
        const seq = Seq.block(state, course.id, sem);
        if (seq) warnings.push({ level: 'no', course: course.id, text: seq + '.' });
        (STUDY_GUIDANCE[course.id] || []).forEach(id => {
          const suggested = list.find(c => c.id === id);
          if (!suggested || suggested.sem < course.sem) return;
          warnings.push({
            level: 'wn',
            course: course.id,
            text: `${course.id}: gợi ý học ${suggested.name} trước (đang xếp ${semShort(suggested.sem)}). Đây không phải điều kiện đăng ký chính thức; hãy xác nhận trên Portal.`
          });
        });
      });
      semesters[sem] = { courses, credits, pastCredits, condCredits, warnings, level: warnings.some(w => w.level === 'no') ? 'no' : warnings.length ? 'wn' : 'ok' };
    }
    const plannedCredits = list.filter(c => !isCond(c)).reduce((n, c) => n + (+c.tc || 0), 0);   // tiến độ so với 138 TC
    return { semesters, plannedCredits, unplanned: all.filter(c => excluded.has(c.id)), progress: Math.min(100, Math.round(plannedCredits / TOTAL_TC * 1000) / 10) };
  }
};

// ---- CN-03: thống kê tiến độ & ĐTBTL (hệ 10) ----
// GDTC, GDQP-AN, Ngoại ngữ nằm ở EXTRAS (không thuộc COURSES) nên không vào ĐTBTL; TC GDTC + GDQP-AN cộng riêng ở tiêu đề Tiến độ.
// Học phần Anh văn / Thể dục thêm vào bảng (khối 'dk') cũng KHÔNG vào 138 TC và ĐTB (CTĐT mục 7.1.5–7.1.6).
const isCond = c => c.block === COND_BLOCK;
const studyCourses = state => listCourses(state).filter(c => !isCond(c));   // học phần tính TC chuyên môn & ĐTB
// Điều kiện phụ đạt: đã tick, hoặc học phần tương ứng (Thể dục 1/2) đã đạt
// Ngoại ngữ: đã nhập chứng chỉ → luôn xét lại theo điểm và hạn tính đến hôm nay (chứng chỉ có thể hết hạn sau khi lưu)
const extraOk = (state, k) => k === 'ngoai' && state.lang ? Lang.check(state.lang).ok : (state.extras || {})[k] === true || (!!EXTRA_COURSE[k] && listCourses(state).some(c => c.id === EXTRA_COURSE[k]) && Grade.accumulated(state.courses[EXTRA_COURSE[k]]));
// ---- Chuẩn ngoại ngữ đầu ra: kiểm tra chứng chỉ đã nhập (state.lang = { cert, <ô>: giá trị }) ----
const Lang = {
  // Giá trị hợp lệ của 1 ô: trong khoảng min–max, đúng bước nhảy; ô chọn → phải là một lựa chọn có sẵn
  valid(f, v) {
    if (v === '' || v === null || v === undefined || !Number.isFinite(+v)) return false;
    if (f.opts) return f.opts.some(o => o[0] === +v);
    return +v >= f.min && +v <= f.max && Math.abs(+v / f.step - Math.round(+v / f.step)) < 1e-9;
  },
  // Ngày cấp nhập bằng 3 ô dd / mm / yyyy. DATE_PARTS: [chữ mờ, số chữ số, tên ô, chữ số đầu lớn nhất còn gõ tiếp được]
  DATE_PARTS: [['dd', 2, 'Ngày', 3], ['mm', 2, 'Tháng', 1], ['yyyy', 4, 'Năm', 9]],
  // 'YYYY-MM-DD' (hoặc bản nháp 'dd/mm/yyyy' gõ dở) → ['dd', 'mm', 'yyyy']
  splitDate: v => { const s = String(v || ''), p = /^\d{4}-/.test(s) ? s.split('-').reverse() : s.split('/'); return [0, 1, 2].map(i => p[i] || ''); },
  // 3 ô → 'YYYY-MM-DD'; cả 3 ô trống → ''; gõ dở → giữ bản nháp (validDate sẽ báo chưa hợp lệ)
  joinDate: ([d, m, y]) => !d && !m && !y ? '' : d && m && y.length === 4 ? `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` : `${d}/${m}/${y}`,
  // Ngày cấp chứng chỉ (l.date, dạng 'YYYY-MM-DD', bắt buộc) → hạn tự tính theo `years` của loại chứng chỉ
  validDate(v) {
    const m = typeof v === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if (!m || +m[1] < 2000 || +m[1] > 2100) return false;
    const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3];
  },
  addYears(iso, n) {   // 29/02 → 28/02 khi năm đích không nhuận
    const [y, m, d] = iso.split('-').map(Number), last = new Date(Date.UTC(y + n, m, 0)).getUTCDate();
    return `${y + n}-${String(m).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
  },
  isFuture(iso, now = new Date()) { const [y, m, d] = iso.split('-'); return new Date(+y, m - 1, +d) > now; },
  // Ngày hết hạn (dùng được đến hết ngày này); '' khi chưa nhập ngày cấp hoặc chứng chỉ không có hạn
  expOf(l) { const c = l && LANG_CERTS[l.cert]; return c && c.years && Lang.validDate(l.date) ? Lang.addYears(l.date, c.years) : ''; },
  // Số ngày còn lại đến hạn (0 = hết hạn cuối ngày hôm nay, âm = đã quá hạn); null khi không tính được hạn
  daysLeft(l, now = new Date()) {
    const e = Lang.expOf(l); if (!e) return null;
    const [y, m, d] = e.split('-'); return Math.round((Date.UTC(+y, m - 1, +d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  },
  SOON: 90,   // còn ≤ 90 ngày → nhắc sắp hết hạn
  expDate: l => Lang.expOf(l).split('-').reverse().join('/'),
  // Nhãn hạn: "hạn 12/05/2028" · "còn 30 ngày (12/05/2028)" · "hết hạn 12/05/2025"
  expText(l) {
    const n = Lang.daysLeft(l); if (n === null) return '';
    return n < 0 ? `hết hạn ${Lang.expDate(l)}` : n === 0 ? 'hết hạn hôm nay' : n <= Lang.SOON ? `còn ${n} ngày (${Lang.expDate(l)})` : `hạn ${Lang.expDate(l)}`;
  },
  optLabel: (f, v) => (f.opts.find(o => o[0] === +v) || [, ''])[1],
  needText: f => f.opts ? Lang.optLabel(f, f.need) + (f.need < Math.max(...f.opts.map(o => o[0])) ? ' trở lên' : '') : `≥ ${f.need}`,
  // { done: đã nhập đủ & hợp lệ, ok: đạt chuẩn, msg: giải thích, errs: ô sai }
  check(l) {
    const c = l && LANG_CERTS[l.cert];
    if (!c) return { done: false, ok: false, msg: 'Chưa chọn chứng chỉ.' };
    const bad = c.fields.filter(f => !Lang.valid(f, l[f.k]));
    const why = f => { const v = l[f.k];
      if (v === '' || v === null || v === undefined) return `Chưa ${f.opts ? 'chọn' : 'nhập'} ${f.label}`;
      if (f.opts || !Number.isFinite(+v) || +v < f.min || +v > f.max) return `${f.label} phải từ ${f.min} đến ${f.max}`;
      return `${f.label} phải theo bước ${f.step} (ví dụ ${f.need})`; };
    if (bad.length) return { done: false, ok: false, msg: bad.map(why).join('; ') + '.' };
    // Thiếu ngày cấp → chưa xét Đạt, không cho lưu. noDate: dữ liệu lưu từ bản cũ chưa có ngày, vẫn giữ để nhập bổ sung
    if (!l.date) return { done: false, ok: false, noDate: true, msg: 'Chưa nhập ngày cấp chứng chỉ.' };
    if (!Lang.validDate(l.date)) return { done: false, ok: false, msg: /^\d{4}-/.test(l.date) ? 'Ngày cấp chứng chỉ không hợp lệ.' : 'Nhập đủ ngày, tháng, năm cấp chứng chỉ.' };
    if (Lang.isFuture(l.date)) return { done: false, ok: false, msg: 'Ngày cấp chứng chỉ không được sau hôm nay.' };
    const fails = c.fields.filter(f => +l[f.k] < f.need).map(f => `${f.label}: ${f.opts ? Lang.optLabel(f, l[f.k]) : l[f.k]} (cần ${Lang.needText(f)})`);
    const sum = c.total ? c.fields.reduce((n, f) => n + +l[f.k], 0) : null;
    if (c.total && sum < c.total) fails.push(`Tổng ${sum} (cần ≥ ${c.total})`);
    const left = Lang.daysLeft(l);
    if (left !== null && left < 0) fails.push(`Chứng chỉ đã hết hạn ngày ${Lang.expDate(l)}`);
    if (fails.length) return { done: true, ok: false, msg: 'Chưa đạt — ' + fails.join('; ') + '.' };
    const what = c.total ? `tổng ${sum} ≥ ${c.total}, ` + c.fields.map(f => `${f.label} ${l[f.k]} ≥ ${f.need}`).join(', ') : c.fields.map(f => f.opts ? Lang.optLabel(f, l[f.k]) : `${c.fields.length > 1 ? f.label + ' ' : ''}${l[f.k]} ≥ ${f.need}`).join(', ');
    return { done: true, ok: true, msg: `Đạt chuẩn đầu ra (${what})${left !== null ? ', ' + Lang.expText(l) : ''}.` };
  },
  // Nhãn ngắn hiện trên ô Ngoại ngữ, ví dụ "IELTS 6.5" / "TOEIC 870"
  short(l) {
    const c = l && LANG_CERTS[l.cert]; if (!c) return '';
    if (c.total) return `${c.name.split(' ')[0]} ${c.fields.reduce((n, f) => n + (+l[f.k] || 0), 0)}`;
    if (c.fields.length > 1) return `${c.name} ${c.fields.map(f => l[f.k]).join('/')}`;   // TOEIC: Nghe–Đọc/Nói–Viết
    const f = c.fields[0]; return f.opts ? `${c.name} · ${Lang.optLabel(f, l[f.k])}` : `${c.name} ${l[f.k]}`;
  }
};
const extraByCourse = (state, k) => (state.extras || {})[k] !== true && extraOk(state, k);
function computeStats(state) {
  const zero = () => Object.fromEntries(Object.keys(BLOCKS).map(k => [k, 0]));
  const o = { tc: 0, tcRaw: 0, N: 0, S: 0, Nall: 0, Sall: 0, blocks: zero(), blocksRaw: zero(), failed: [] };
  listCourses(state).filter(isCond).forEach(c => { const r = state.courses[c.id]; if (Grade.hasScore(r) && !Grade.passed(r)) o.failed.push(c); });
  studyCourses(state).forEach(c => {
    const r = state.courses[c.id];
    if (Grade.hasScore(r) && !Grade.passed(r)) o.failed.push(c);       // chưa đạt (< 5,0), chưa học lại
    if (Grade.hasScore(r)) { o.Nall += c.tc; o.Sall += Grade.best(r) * c.tc; }   // ĐTB: mọi môn có điểm, kể cả môn rớt
    if (!Grade.accumulated(r)) return;
    o.blocksRaw[c.block] += c.tc; o.tcRaw += c.tc;
    if (Grade.hasScore(r)) { const s = Grade.best(r); o.N += c.tc; o.S += s * c.tc; }
  });
  // Mỗi khối chỉ tính tối đa đúng số TC quy định (56/38/34/10) → tổng không vượt 138
  Object.keys(BLOCKS).forEach(k => { o.blocks[k] = Math.min(o.blocksRaw[k], BLOCKS[k].tc); o.tc += o.blocks[k]; });
  o.avg10 = o.N ? o.S / o.N : 0;       // ĐTBTL hệ 10 = Σ(điểm × TC) / Σ TC (Điều 15, môn đạt có điểm)
  o.avgAll = o.Nall ? o.Sall / o.Nall : 0;   // ĐTB hệ 10 gồm cả môn rớt (Điều 15a) — dùng cho cảnh báo dưới 5.0
  // Học phần BẮT BUỘC chưa tích lũy: các HP cố định loại BB + HP loại BB trong danh mục (7.1.1 LLCT – Pháp luật),
  // kể cả HP chưa được thêm vào bảng. Đủ số TC của khối chưa thay được HP bắt buộc.
  const required = [...COURSES.filter(c => c.type === 'BB'), ...Object.values(CATALOG).filter(c => c.type === 'BB' && !GROUPS.gdk.ids.includes(c.id))];   // Anh văn/Thể dục xét ở Điều kiện phụ
  o.missingBB = required.filter((c, i, a) => a.findIndex(x => x.id === c.id) === i && !Grade.accumulated(state.courses[c.id]));
  o.structure = checkStructure(state);
  return o;
}

// ---- Cơ cấu nhóm học phần tự chọn & phương án tốt nghiệp (QĐ 1175 Điều 17.3b: đủ số HP và tổng TC theo CTĐT) ----
// Đủ tổng TC của khối chưa đủ để tốt nghiệp: từng nhóm lựa chọn phải đạt mức tối thiểu.
// Mức của 7.1.2 / 7.1.3 / 7.2.3 theo CTĐT (ghi trong catalog.js); 7.2.2.1 ≥ 16 TC, 7.2.2.2 ≥ 8 TC (nhận phần dư của 7.2.2.1).
const STRUCTURE = { r7221: 16, r7222: 8, toan: 4, khtn: 6, moitruong: 2, khxh: 2 };
function checkStructure(state) {
  const got = studyCourses(state).filter(c => Grade.accumulated(state.courses[c.id]));
  const tc = list => list.reduce((n, c) => n + c.tc, 0);
  const inGroup = (g, test = () => true) => got.filter(c => c.added && c.group === g && test(c.id));
  const has = (id, g) => got.some(c => c.id === id && (!g || c.group === g));
  const items = [];
  const need = (code, name, have, min) => items.push({ code, name, have, need: min, ok: have >= min, text: `${code} ${name}: ${have}/${min} TC` });
  need('7.1.2', 'KHXH – Kinh tế – Kỹ năng', tc(inGroup('g712')), STRUCTURE.khxh);
  need('7.1.3', 'Toán tự chọn', tc(inGroup('g713', id => /^MTH/.test(id))), STRUCTURE.toan);
  need('7.1.3', 'Khoa học tự nhiên', tc(inGroup('g713', id => /^(CHE|BIO|PHY)/.test(id))), STRUCTURE.khtn);
  need('7.1.3', 'Khoa học Trái đất – Môi trường', tc(inGroup('g713', id => /^(GEO|ENV)/.test(id))), STRUCTURE.moitruong);
  const a7221 = tc(got.filter(c => !c.added && c.block === 'cn'));            // HP chuyên ngành trong lộ trình (mục 7.2.2.1)
  need('7.2.2.1', 'Học phần chuyên ngành', a7221, STRUCTURE.r7221);
  need('7.2.2.2', 'Tự chọn ngành/chuyên ngành (gồm phần dư 7.2.2.1)', Math.max(0, a7221 - STRUCTURE.r7221) + tc(inGroup('g7222')), STRUCTURE.r7222);
  // 7.2.3: một trong 3 phương án hoàn chỉnh — không nhận cách ghép chỉ đủ tổng 10 TC
  const pa3Parts = ['CSC18105', 'CSC15012', 'CSC16107'].filter(id => has(id, 'g723'));
  const pa = has('CSC10251') ? 'Phương án 1' : has('CSC10252') ? 'Phương án 2' : has('CSC10204', 'g723') && pa3Parts.length ? 'Phương án 3' : '';
  const paNote = pa ? pa : has('CSC10204', 'g723') ? 'thiếu 1 HP 4 TC của phương án 3' : pa3Parts.length ? 'thiếu Thực tập dự án tốt nghiệp (CSC10204) của phương án 3' : 'chưa hoàn thành phương án nào';
  items.push({ code: '7.2.3', name: 'Phương án tốt nghiệp', ok: !!pa, text: `7.2.3 Tốt nghiệp: ${paNote}` });
  return { items, missing: items.filter(x => !x.ok), ok: items.every(x => x.ok) };
}

// ---- CN-07: What-if (kết quả mô phỏng KHÔNG ghi vào dữ liệu thật) ----
// Học kỳ đang học: học kỳ sớm nhất có môn "Đang học" (hoặc học lại / cải thiện chờ điểm);
// chưa có môn nào như vậy → học kỳ sớm nhất còn môn chưa có điểm đạt; đã xong hết → '' (tất cả học kỳ)
const currentSem = state => {
  const all = studyCourses(state), first = list => list.length ? Math.min(...list.map(c => +c.sem)) : null;
  return first(all.filter(c => { const r = state.courses[c.id]; return !!r && (r.status === 'doing' || ((r.status === 'retake' || r.status === 'improve') && !Grade.hasCurrent(r))); }))
    ?? first(all.filter(c => !Grade.passed(state.courses[c.id]))) ?? '';
};
const WHATIF = {
  targets: { 'Trung bình': 5, 'Khá': 7, 'Giỏi': 8, 'Xuất sắc': 9 },
  FLOOR: 5,                                        // SRS: mỗi HP phải ≥ 5.0
  rank(avg) {
    const t = Object.entries(WHATIF.targets).sort((a, b) => b[1] - a[1]).find(([, v]) => avg + EPS >= v);
    return t ? t[0] : avg + EPS >= 4 ? 'Yếu' : 'Kém';   // QĐ 1175 Điều 15.2b: loại không đạt — Yếu (4 đến cận 5), Kém (dưới 4)
  },
  // Học phần được nhập điểm giả định:
  //   • chưa có điểm đạt (chưa học / đang học / chưa đạt cần học lại), hoặc
  //   • đang có lần học mới (học lại / cải thiện / đang học) chưa có điểm — điểm thử sẽ THAY điểm chính thức hiện có
  pending: (c, courses = {}) => {
    const r = courses[c.id];
    return !Grade.passed(r) || (!!r && Array.isArray(r.history) && r.history.length > 0 && !Grade.hasCurrent(r) && ['retake', 'improve', 'doing'].includes(r.status));
  },
  // Thống kê tích lũy tính ĐẾN HẾT học kỳ sem (bỏ mọi lần học ở kỳ sau) — dùng cho mục tiêu "đến hết HK n"
  statsUpTo(list, courses, sem) {
    const o = { S: 0, N: 0, Sall: 0, Nall: 0, tc: 0 };
    list.forEach(c => {
      const r = courses[c.id]; if (!r) return;
      const hist = (r.history || []).filter(h => h.sem <= sem), cur = c.sem <= sem;
      if (!hist.length && !cur) return;
      const upto = { status: cur ? r.status : 'done', score: cur ? r.score : null, history: hist };
      if (Grade.hasScore(upto)) { o.Nall += c.tc; o.Sall += Grade.best(upto) * c.tc; }
      if (!Grade.accumulated(upto)) return;
      o.tc += c.tc;
      if (Grade.hasScore(upto)) { o.N += c.tc; o.S += Grade.best(upto) * c.tc; }
    });
    return o;
  },
  // ĐTBTL' = (S + Σ a'·n') / (N + Σ n'). Điểm thử thay điểm chính thức theo SCORE_RULE:
  //   môn chưa tính tích lũy → thêm nếu ≥ 5; môn đang tính (lần cải thiện chờ điểm) → thay điểm cũ, < 5 thì mất tín chỉ.
  predict(st, assumed, list, courses = {}, semester = '') {
    let a = 0, n = 0, skipped = 0, termS = 0, termN = 0, dAll = 0, nAll = 0;
    list.forEach(c => {
      const record = courses[c.id] || {}, pending = WHATIF.pending(c, courses);
      const raw = assumed[c.id], simulated = pending && Grade.valid(raw);
      const s = simulated ? Grade.round1(raw) : null;
      if (simulated) {
        const old = Grade.hasScore(record) ? Grade.best(record) : null, counted = old !== null && Grade.accumulated(record);
        const next = SCORE_RULE === 'max' && old !== null ? Math.max(s, old) : s;   // điểm chính thức sau lần học thử
        if (old === null) { dAll += next * c.tc; nAll += c.tc; } else dAll += (next - old) * c.tc;   // ĐTB gồm môn rớt
        if (counted) { if (next >= PASS) a += (next - old) * c.tc; else { a -= old * c.tc; n -= c.tc; } }
        else if (next >= PASS) { a += next * c.tc; n += c.tc; }
        if (next < PASS) skipped++;
      }
      // ĐTB học kỳ đang chọn: tính CẢ môn dưới 5.0. Mỗi lần học tính ở đúng học kỳ của nó (khớp bảng ĐTB theo học kỳ):
      // lần hiện tại → điểm thử nếu có, nếu không lấy điểm thật của lần này; các lần trước → điểm trong lịch sử.
      if (semester) {
        const termScore = String(c.sem) !== String(semester) ? null : simulated ? s : Grade.hasCurrent(record) ? Grade.round1(record.score) : null;
        if (termScore !== null) { termS += termScore * c.tc; termN += c.tc; }
        (record.history || []).filter(h => String(h.sem) === String(semester)).forEach(h => { termS += Grade.round1(h.score) * c.tc; termN += c.tc; });
      }
    });
    const N = st.N + n, avg = N ? (st.S + a) / N : 0, NA = (st.Nall || 0) + nAll;
    return {
      avg, rank: N ? WHATIF.rank(avg) : 'Chưa có điểm', tc: N, added: n, skipped, avgAll: NA ? ((st.Sall || 0) + dAll) / NA : 0, tcAll: NA,
      addedS: a, termAvg10: termN ? termS / termN : null, termCredits: termN
    };
  },
  // Tính điểm hệ 10 tối thiểu trên các tín chỉ còn lại cho mục tiêu học kỳ hoặc tốt nghiệp.
  need(st, T, { scope = 'graduation', semester = '', assumed = {}, list = [], courses = {} } = {}) {
    if (scope === 'semester' && !semester) return { status: 'select-term', R: 0, ok: false };
    const scopedAssumed = { ...assumed };
    if (scope === 'semester') list.filter(c => c.sem > +semester).forEach(c => { delete scopedAssumed[c.id]; });
    // Mục tiêu "đến hết HK n": điểm thật cũng chỉ lấy đến hết HK n (không lấy điểm của các kỳ sau)
    const base = scope === 'semester' ? WHATIF.statsUpTo(list, courses, +semester) : st;
    const projection = WHATIF.predict(base, scopedAssumed, list, courses);
    let R;
    if (scope === 'semester') {
      // Tín chỉ còn trống của kỳ: môn CHƯA CÓ ĐIỂM (thật hoặc thử). Môn đã có điểm dưới 5.0 không còn trống: kỳ này không
      // kéo điểm được nữa (phải học lại ở kỳ sau). Môn đang cải thiện đã có điểm cũ trong tổng → không tính lại.
      const period = list.filter(c => String(c.sem) === String(semester) && WHATIF.pending(c, courses) && !Grade.accumulated(courses[c.id]));
      R = period.filter(c => !Grade.valid(scopedAssumed[c.id]) && !Grade.hasCurrent(courses[c.id])).reduce((sum, c) => sum + c.tc, 0);
    } else R = Math.max(0, TOTAL_TC - st.tc - projection.added);
    const baseS = base.S + projection.addedS, baseN = base.N + projection.added;
    if (!R) {
      const avg = baseN ? baseS / baseN : 0;
      return { raw: avg, x: avg, ok: avg + EPS >= T, R: 0, done: true, status: avg + EPS >= T ? 'safe' : 'impossible' };
    }
    const raw = (T * (baseN + R) - baseS) / R;
    const x = Math.max(raw, WHATIF.FLOOR);
    const status = raw > 10 + EPS ? 'impossible' : raw > 8.5 ? 'risk' : raw > 6.5 ? 'effort' : 'safe';
    return { raw, x, ok: raw <= 10 + EPS, R, done: false, status };
  }
};

// ---- Gợi ý học cải thiện theo ĐIỂM MỤC TIÊU từng học phần (mở rộng CN-07) ----
// Điểm mục tiêu nhập ở tab Học phần (state.courses[id].target). Môn đã có điểm thật mà điểm mục tiêu LỚN HƠN
// điểm thật → đề xuất học cải thiện (môn chưa đạt → bắt buộc học lại). Chỉ mô phỏng, không ghi vào điểm thật.
const IMPROVE = {
  hasTarget: r => !!r && Grade.valid(r.target),
  // Thay điểm môn bằng điểm mục tiêu → tổng mới (chỉ đề xuất khi mục tiêu > điểm chính thức hiện tại)
  _shift(x) {
    const t = x.target, newIn = t >= PASS;                 // điểm mới có được tính tích lũy không
    if (x.counted) return newIn ? { S: (t - x.old) * x.tc, N: 0 } : { S: 0, N: 0 };
    return newIn ? { S: t * x.tc, N: x.tc } : { S: 0, N: 0 };   // môn chưa đạt: thêm mới vào ĐTBTL
  },
  _avg: (S, N) => N ? S / N : 0,
  suggest(state, st) {
    const list = [];
    studyCourses(state).forEach(c => {
      const r = state.courses[c.id];
      if (!Grade.hasScore(r) || !IMPROVE.hasTarget(r)) return;
      const old = Grade.best(r), target = Grade.round1(Math.min(10, Math.max(0, +r.target)));
      if (target <= old) return;                          // mục tiêu không lớn hơn điểm thật → không đề xuất
      const x = { id: c.id, name: c.name, tc: c.tc, sem: c.sem, old, target, letter: Grade.letter(old),
        counted: Grade.accumulated(r), failed: !Grade.passed(r) };
      const d = IMPROVE._shift(x);
      x.d10 = IMPROVE._avg(st.S + d.S, st.N + d.N) - st.avg10;   // mức tăng ĐTBTL nếu chỉ học lại riêng môn này
      list.push(x);
    });
    list.sort((a, b) => a.sem - b.sem || a.old - b.old);
    const tot = list.reduce((t, x) => { const d = IMPROVE._shift(x); t.S += d.S; t.N += d.N; return t; }, { S: st.S, N: st.N });
    const avg10 = IMPROVE._avg(tot.S, tot.N);
    return { list, avg10, rank: tot.N ? WHATIF.rank(avg10) : 'Chưa có điểm' };
  }
};
