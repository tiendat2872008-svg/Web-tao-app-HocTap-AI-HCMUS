const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const sourceRoot = path.resolve(process.argv[2] || 'work/review-final');
const label = process.argv[3] || 'final';
const outputRoot = path.join(__dirname, 'results');
fs.mkdirSync(outputRoot, { recursive: true });

// A minimal DOM isolates application controllers. Rendering and domain functions
// remain the original source. Native dialogs have deterministic test responses.
function element() {
  return {
    dataset: {}, style: {}, innerHTML: '', textContent: '', isConnected: true,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute() {}, focus() {}, select() {}, insertAdjacentHTML() {},
    querySelector() { return element(); }, querySelectorAll() { return []; }
  };
}

function boot(options = {}) {
  const handlers = {};
  const elements = new Map();
  const memory = options.memory || new Map();
  const windowHandlers = {};
  const context = vm.createContext({
    console, Date,
    URL: { createObjectURL(blob) { context.lastBlob = blob; return 'blob:audit'; }, revokeObjectURL() {} },
    Blob: class { constructor(parts, options) { this.parts = parts; this.type = options?.type; } },
    FileReader: class { readAsText(file) { if(file.readError) { this.onerror?.({}); return; } this.result = file.content; this.onload?.({}); } },
    setTimeout() { return 1; }, clearTimeout() {},
    location: { hash: '' },
    localStorage: {
      getItem(key) { if(context.readError) throw new Error("SecurityError"); return memory.get(key) ?? null; },
      setItem(key, value) { if(context.writeError) throw new Error("QuotaExceededError"); memory.set(key, value); }
    },
    prompt() { return context.promptAnswer; },
    confirm() { return context.confirmAnswer; },
    promptAnswer: null, confirmAnswer: true,
    window: { addEventListener(type, callback) { windowHandlers[type] = callback; } },
    document: {
      documentElement: { dataset: {} }, body: element(),
      querySelector(selector) {
        if (!elements.has(selector)) elements.set(selector, element());
        return elements.get(selector);
      },
      querySelectorAll() { return []; }, createElement() { const e = element(); e.click = () => { context.downloadClicked = true; }; return e; },
      addEventListener(type, callback) { handlers[type] = callback; }
    }
  });
  for (const file of ['data', 'catalog', 'grading', 'gpa', 'storage', 'views', 'app']) {
    vm.runInContext(fs.readFileSync(path.join(sourceRoot, `js/${file}.js`), 'utf8'), context, { filename: `${file}.js` });
  }
  vm.runInContext(`
    render = () => {};
    globalThis.api = {
      Store, Grade, Plan, TermStats, COURSES, CATALOG, GROUPS, CAMPUS, EXTRAS, viewDash, viewWhatif, viewData, viewGpaTerms, doExport,
      listCourses, matchQ, modalTable, modalIds, viewCourses, viewSchedule,
      setStatus, moveCourse, setPlanMembership, computeStats, Sched, viewModal, WHATIF, IMPROVE, doUndo,
      ...(typeof Again !== "undefined" ? { Again, AG, confirmAgainDialog, closeAgainDialog, studyAgain, doUndo } : {}),
      get state() { return S; },
      reset(value) { S = Store.fix(value || Store.fresh()); if (typeof AG !== "undefined") AG.open = false; M.open = false; },
      reload() { S = Store.load(); }, persist
    };
  `, context);
  return { context, api: context.api, handlers, elements, memory, windowHandlers };
}

const { context, api, handlers, elements, memory, windowHandlers } = boot();
const results = [];
const copy = value => JSON.parse(JSON.stringify(value));
const state = () => api.state;
function canPickAgain(id,sem) {
 const html=api.viewModal(state(),{open:true,sem,group:'',sub:'',q:''});
 if(html.includes(`data-again="${id}"`)) return true;
 return Object.keys(api.GROUPS).some(group=>api.modalTable(state(),{sem,group,sub:'',q:''}).includes(`data-pick="${id}"`));
}

const semester = id => api.listCourses(state()).find(c => c.id === id).sem;
function setup(id, score, sem) {
  api.reset();
  state().courses[id] = { status: 'done', score };
  if (sem) { state().semCount = Math.max(8, sem); api.moveCourse(id, sem); }
}
function attempt(id, status, next) {
  context.promptAnswer = String(next);
  api.setStatus(id, status);
  if (api.AG && api.AG.open) { elements.get('#agSem').value = String(next); api.confirmAgainDialog(); }
}
function score(id, value) {
  handlers.change({ target: { dataset: { sc: id }, value: String(value) } });
}
function test(id, group, name, expected, operation) {
  api.reset();
  context.promptAnswer = null;
  context.confirmAnswer = true; context.writeError = false; context.readError = false;
  try {
    const actual = operation();
    assert.deepEqual(copy(actual), copy(expected));
    results.push({ id, group, name, method: 'Node VM, original application functions/controllers', status: 'PASS', expected, actual });
  } catch (error) {
    results.push({ id, group, name, method: 'Node VM, original application functions/controllers', status: 'FAIL', expected, actual: error.actual, error: error.message });
  }
}

const A = 'Học lại và học cải thiện';
test('A01', A, 'Vi tích phân 1: điểm 6 HK1, cải thiện HK2, giữ lịch sử', { sem: 2, score: null, history: [{ score: 6, sem: 1, kind: 'improve' }] }, () => {
  setup('MTH00021', 6); attempt('MTH00021', 'improve', 2);
  return { sem: semester('MTH00021'), score: state().courses.MTH00021.score, history: state().courses.MTH00021.history };
});
test('A02', A, 'Vi tích phân 2: điểm 3 HK2, học lại HK3', { sem: 3, score: null, previous: 3 }, () => {
  setup('MTH00022', 3); attempt('MTH00022', 'retake', 3);
  return { sem: semester('MTH00022'), score: state().courses.MTH00022.score, previous: state().courses.MTH00022.history[0].score };
});
test('A03', A, 'Học lại hai lần rồi đạt: 3 → 4 → 5, không cộng trùng tín chỉ', { sem: 4, history: 2, earned: 4, best: 5 }, () => {
  setup('MTH00022', 3); attempt('MTH00022', 'retake', 3); score('MTH00022', 4);
  attempt('MTH00022', 'retake', 4); score('MTH00022', 5);
  return { sem: semester('MTH00022'), history: state().courses.MTH00022.history.length, earned: api.computeStats(state()).tc, best: api.Grade.best(state().courses.MTH00022) };
});
test('A04', A, 'Môn cần cải thiện có thể chọn tại mọi HK2–8', true, () => {
  setup('MTH00021', 6);
  state().courses.MTH00021.status = 'improve';
  return [2, 3, 4, 5, 6, 7, 8].every(sem => canPickAgain('MTH00021',sem));
});
test('A05', A, 'Môn trượt có thể chọn tại mọi HK3–8', true, () => {
  setup('MTH00022', 3);
  return [3,4,5,6,7,8].every(sem => canPickAgain('MTH00022',sem));
});
test('A06', A, 'Lọc HK1 vẫn xem được lần học HK1 sau khi chuyển sang HK2', true, () => {
  setup('MTH00021', 6); attempt('MTH00021', 'improve', 2);
  return api.viewCourses(state(), { q: '', sem: '1', block: '' }).includes('MTH00021');
});
test('A07', A, 'Cancel hộp nhập kỳ không đổi dữ liệu lần học', true, () => {
  setup('MTH00021', 6); const before = JSON.stringify(state());
  context.promptAnswer = null; api.setStatus('MTH00021', 'improve'); if (api.AG?.open) api.closeAgainDialog();
  return before === JSON.stringify(state());
});
test('A08', A, 'Từ chối kỳ cũ, cùng kỳ, số lẻ và kỳ vượt 12', true, () => {
  return ['0', '1', '1.5', '13', '', 'abc'].every(answer => {
    setup('MTH00021', 6); const before = JSON.stringify(state());
    context.promptAnswer = answer; attempt('MTH00021', 'improve', answer);
    return before === JSON.stringify(state());
  });
});
test('A09', A, 'Học quá 8 kỳ: tạo lần cải thiện ở HK9 và tăng số kỳ', { sem: 9, count: 9 }, () => {
  setup('MTH00021', 6, 8); attempt('MTH00021', 'improve', 9);
  return { sem: semester('MTH00021'), count: state().semCount };
});
test('A10', A, 'Bấm Cancel khi hỏi hủy lần cải thiện phải giữ nguyên trạng thái và tín chỉ', { status: 'improve', credits: 4 }, () => {
  setup('MTH00021', 6); attempt('MTH00021', 'improve', 2);
  context.confirmAnswer = false; api.setStatus('MTH00021', '');
  return { status: state().courses.MTH00021.status, credits: api.computeStats(state()).tc };
});
test('A11', A, 'Môn đã bỏ khỏi kế hoạch khi chọn học lại phải được xếp vào kỳ mới', true, () => {
  setup('MTH00021', 3); api.setPlanMembership('MTH00021', false);
  attempt('MTH00021', 'retake', 2);
  return api.Plan.analyze(state()).semesters[2].courses.some(c => c.id === 'MTH00021');
});
test('A12', A, 'Chuyển lần học về kỳ có lịch sử phải tránh đếm 2 lần cùng môn cùng kỳ', 4, () => {
  setup('MTH00021', 3); attempt('MTH00021', 'retake', 2);
  api.moveCourse('MTH00021', 1);
  return api.TermStats.compute(state()).rows.find(r => r.sem === 1).registered;
});
test('A13', A, 'Lưu và tải lại còn đủ điểm, lịch sử và học kỳ', { sem: 3, previous: 6, score: 7 }, () => {
  setup('MTH00021', 6); attempt('MTH00021', 'improve', 3); score('MTH00021', 7);
  api.persist(); api.reload();
  return { sem: semester('MTH00021'), previous: state().courses.MTH00021.history[0].score, score: state().courses.MTH00021.score };
});
test('A14', A, 'Sau khi đạt, chọn Học lại được chuyển sang Học cải thiện', 'improve', () => {
  setup('MTH00022', 5); attempt('MTH00022', 'retake', 3);
  return state().courses.MTH00022.status;
});

const B = 'Các môn toán và cơ sở ngành';
const maths = api.COURSES.filter(c => c.id.startsWith('MTH'));
const foundations = api.COURSES.filter(c => c.block === 'cs');
for (const [id, courses, kind, initial] of [
  ['B01', maths, 'retake', 3], ['B02', maths, 'improve', 6],
  ['B03', foundations, 'retake', 3], ['B04', foundations, 'improve', 6]
]) {
  test(id, B, `${courses.length} môn ${id <= 'B02' ? 'toán' : 'cơ sở ngành'} dùng được luồng ${kind}`, true, () => courses.every(c => {
    setup(c.id, initial); attempt(c.id, kind, c.sem + 1);
    return semester(c.id) === c.sem + 1 && state().courses[c.id].history.length === 1;
  }));
}
test('B05', B, 'Danh mục thêm ở kỳ sau có đầy đủ 6 môn toán bắt buộc cần học lại', true, () => {
  return maths.every(c => { state().courses[c.id]={status:'retake',score:3}; return canPickAgain(c.id,c.sem+1); });
});
test('B06', B, 'Danh mục thêm ở kỳ sau có đủ 10 môn cơ sở ngành cần học lại', true, () => {
  return foundations.every(c => { state().courses[c.id]={status:'retake',score:3}; return canPickAgain(c.id,c.sem+1); });
});
test('B07', B, 'Môn toán tự chọn chưa thêm vẫn chọn được', true, () => {
  const html = api.modalTable(state(), { sem: 3, group: 'g713', sub: '', q: 'MTH00051' });
  return html.includes('data-pick="MTH00051"');
});
test('B08', B, 'Môn toán tự chọn đã trượt vẫn chọn học lại từ danh mục kỳ sau', true, () => {
  state().added.push({ id: 'MTH00051', sem: 1, group: 'g713' });
  state().courses.MTH00051 = { score: 3, status: 'retake' };
  return canPickAgain('MTH00051',3);
});

const C = 'Tìm kiếm';
const discrete = api.COURSES.find(c => c.id === 'MTH00045');
const calculus = api.COURSES.find(c => c.id === 'MTH00021');
for (const [id, q, course, expected] of [
  ['C01', 'â', discrete, false], ['C02', 'â', calculus, true],
  ['C03', 'Â', discrete, false], ['C04', 'a\u0302', discrete, false],
  ['C05', 'MTH00045', discrete, true], ['C06', 'mth00045', discrete, true],
  ['C07', 'TOÁN RỜI RẠC', discrete, true], ['C08', 'zzzzzz', discrete, false],
  ['C09', '', discrete, true], ['C10', '  Toán rời rạc  ', discrete, true]
]) test(id, C, `Tìm ${JSON.stringify(q)} trong ${course.name}`, expected, () => api.matchQ(course, q));

const D = 'Cơ sở học';
test('D01', D, 'Ô chọn cơ sở chỉ có Nguyễn Văn Cừ', false, () => api.viewSchedule(state()).includes('<option>Linh Trung</option>'));
test('D02', D, 'Ghi chú lịch học bỏ thông tin Linh Trung', false, () => api.viewSchedule(state()).includes('Linh Trung: tiết'));
test('D03', 'Dữ liệu và lịch học, ca biên', 'Lịch Nguyễn Văn Cừ thông thường vẫn kiểm tra và tính giờ đúng', { error: '', label: '07:00–09:30' }, () => ({
  error: api.Sched.check(1, 3, 'Nguyễn Văn Cừ'), label: api.Sched.label({ campus: 'Nguyễn Văn Cừ', start: 1, len: 3 })
}));

const R = 'Dữ liệu và lịch học, ca biên';
test('R01', R, 'Điểm 0 được giữ khi đưa vào lịch sử', 0, () => {
  setup('MTH00021', 0); attempt('MTH00021', 'retake', 2);
  return state().courses.MTH00021.history[0].score;
});
test('R02', R, 'Store.fix loại lịch có tiết 999 vượt phạm vi cơ sở', 0, () => {
  const s = api.Store.fresh(); s.schedule = [{ course: 'MTH00021', campus: 'Nguyễn Văn Cừ', day: 0, start: 999, len: 1 }];
  return api.Store.fix(s).schedule.length;
});
test('R03', R, 'Store.fix loại lịch có tiết lẻ 1.5 ở Nguyễn Văn Cừ', 0, () => {
  const s = api.Store.fresh(); s.schedule = [{ course: 'MTH00021', campus: 'Nguyễn Văn Cừ', day: 0, start: 1.5, len: 1 }];
  return api.Store.fix(s).schedule.length;
});
test('R04', R, 'Store.fix loại lịch có số tiết kéo dài quá tiết cuối', 0, () => {
  const s = api.Store.fresh(); s.schedule = [{ course: 'MTH00021', campus: 'Nguyễn Văn Cừ', day: 0, start: 15, len: 6 }];
  return api.Store.fix(s).schedule.length;
});
test('R05', R, 'Store.fix không nhận điểm lịch sử dạng boolean true', false, () => {
  const s = api.Store.fresh(); s.courses.MTH00021 = { score: null, status: 'retake', history: [{ score: true, sem: 1 }] };
  return !!api.Store.fix(s).courses.MTH00021.history?.length;
});
test('R06', R, 'Hai buổi thực sự giao giờ có cảnh báo', 1, () => {
  const e = { course: 'MTH00021', campus: 'Nguyễn Văn Cừ', day: 0, start: 1, len: 3 };
  return api.Sched.clashes([e], { ...e, start: 3 }).length;
});
test('R07', R, 'Hai buổi liền kề không báo trùng', 0, () => {
  const e = { course: 'MTH00021', campus: 'Nguyễn Văn Cừ', day: 0, start: 1, len: 3 };
  return api.Sched.clashes([e], { ...e, start: 4 }).length;
});
test('R08', R, 'Lịch sử điểm dưới 0 và trên 10 bị loại đúng mô tả bộ lọc', 0, () => {
  const s = api.Store.fresh(); s.courses.MTH00021 = { score: null, status: 'retake', history: [{ score: -5, sem: 1 }, { score: 20, sem: 2 }] };
  return api.Store.fix(s).courses.MTH00021.history?.length || 0;
});

const G = 'Đối chiếu QĐ 1175, cần xác nhận áp dụng riêng K2026';
test('G01', G, 'Điểm cải thiện giảm 8 → 6: điểm chính thức theo Điều 14 là 6', 6, () => {
  setup('MTH00021', 8); attempt('MTH00021', 'improve', 2); score('MTH00021', 6);
  return api.Grade.best(state().courses.MTH00021);
});
test('G02', G, 'Điểm cải thiện giảm 8 → 3: trạng thái đạt theo điểm cuối phải là false', false, () => {
  setup('MTH00021', 8); attempt('MTH00021', 'improve', 2); score('MTH00021', 3);
  return api.Grade.passed(state().courses.MTH00021);
});
test('G03', G, 'Điểm học lại tăng 3 → 6 trùng điểm chính thức lần cuối', 6, () => {
  setup('MTH00021', 3); attempt('MTH00021', 'retake', 2); score('MTH00021', 6);
  return api.Grade.best(state().courses.MTH00021);
});
test('G04', G, 'Điểm học lại giảm 4 → 2: điểm chính thức theo Điều 14 là 2', 2, () => {
  setup('MTH00021', 4); attempt('MTH00021', 'retake', 2); score('MTH00021', 2);
  return api.Grade.best(state().courses.MTH00021);
});

const H = 'Mở rộng học lại và tìm kiếm';
test('H01', H, 'Ngừng gợi ý học lại sau khi đạt điểm lần mới', false, () => {
  setup('MTH00022', 3); attempt('MTH00022', 'retake', 3); score('MTH00022', 5);
  return canPickAgain('MTH00022',4);
});
test('H02', H, 'Tiếp tục hiện học lại sau lần học lại vẫn trượt', true, () => {
  setup('MTH00022', 3); attempt('MTH00022', 'retake', 3); score('MTH00022', 4);
  return canPickAgain('MTH00022',4);
});
test('H03', H, 'Môn cải thiện trượt điểm lần mới phải hiện học lại', true, () => {
  setup('MTH00021', 8); attempt('MTH00021', 'improve', 2); score('MTH00021', 3);
  return canPickAgain('MTH00021',3);
});
test('H04', H, 'Môn cải thiện chuyển sang Đang học vẫn giữ tín chỉ lần đã đạt', 4, () => {
  setup('MTH00021', 6); attempt('MTH00021', 'improve', 2); api.setStatus('MTH00021','doing');
  return api.computeStats(state()).tc;
});
test('H05', H, 'Hoàn tác tạo lần học mới khôi phục điểm và kỳ cũ', {sem:1,score:6,history:0}, () => {
  setup('MTH00021', 6); attempt('MTH00021', 'improve', 2); api.doUndo();
  return {sem:semester('MTH00021'),score:state().courses.MTH00021.score,history:state().courses.MTH00021.history?.length||0};
});
test('H06', H, 'Cho phép lần học mới ở biên HK12', 12, () => {
  setup('MTH00021',6,11); attempt('MTH00021','improve',12); return semester('MTH00021');
});
test('H07', H, 'Từ chối lần học vượt biên HK12', 12, () => {
  setup('MTH00021',6,12); attempt('MTH00021','improve',13); return semester('MTH00021');
});
for(const [id,q,c,expected] of [
  ['H08','toan roi rac',discrete,true],['H09','vi tich phan',calculus,true],
  ['H10','Vì',calculus,false],['H11','Vi ti\u0301ch pha\u0302n',calculus,true]
]) test(id,H,`Tìm mở rộng ${JSON.stringify(q)} trong ${c.name}`,expected,()=>api.matchQ(c,q));

const I = 'Mở rộng nhập và chuyển đổi dữ liệu';
test('I01', I, 'Từ chối courses là mảng JSON', false, () => api.Store.validate({version:'K2026',courses:[]}));
test('I02', I, 'Sau nhập courses=[], nhập điểm rồi lưu/tải vẫn giữ điểm',6,()=>{
  const s=api.Store.fresh(); s.courses=[]; api.reset(s); score('MTH00021',6); api.persist(); api.reload();
  return state().courses.MTH00021?.score ?? null;
});
test('I03', I, 'Chặn bản ghi lịch sử trùng môn và trùng kỳ, không đếm 8 TC',4,()=>{
  const s=api.Store.fresh(); s.planSem.MTH00021=3;
  s.courses.MTH00021={status:'retake',score:null,history:[{score:3,sem:1},{score:4,sem:1}]};
  api.reset(s); return api.TermStats.compute(state()).rows.find(r=>r.sem===1).registered;
});
test('I04', I, 'Không tự đổi một cơ sở hoàn toàn không tồn tại thành NVC',0,()=>{
  const s=api.Store.fresh(); s.schedule=[{course:'MTH00021',campus:'CO_SO_KHONG_TON_TAI',day:0,start:1,len:3}];
  return api.Store.fix(s).schedule.length;
});
test('I05', I, 'Giữ cơ sở và giờ của lịch cũ LT khi đọc dữ liệu, hoặc có cờ yêu cầu xác nhận chuyển',true,()=>{
  const s=api.Store.fresh(); s.schedule=[{course:'MTH00021',campus:'Linh Trung',day:0,start:1,len:3}];
  const fixed=api.Store.fix(s),e=fixed.schedule[0];
  return e?.campus==='Linh Trung' || !!fixed.migrationWarnings?.length || (!!e?.migrated && !!api.Store.notes?.length);
});
test('I06', I, 'Lịch cũ Linh Trung tiết 3.5 có cơ chế lưu giữ hoặc báo cáo mục bị loại',true,()=>{
  const s=api.Store.fresh(); s.schedule=[{course:'MTH00021',campus:'Linh Trung',day:0,start:3.5,len:2}];
  const fixed=api.Store.fix(s);
  return fixed.schedule.length===1 || !!fixed.migrationWarnings?.length || !!api.Store.notes?.length;
});
test('I07', I, 'Nhập lịch có mã học phần lạ bị loại',0,()=>{
  const s=api.Store.fresh(); s.schedule=[{course:'KHONG_CO_MON_NAY',campus:'Nguyễn Văn Cừ',day:0,start:1,len:3}];
  return api.Store.fix(s).schedule.length;
});
test('I08', I, 'Môn sai nhóm bị loại hoặc sửa về đúng khối kèm ghi chú',true,()=>{
  const s=api.Store.fresh(); s.added=[{id:'MTH00051',group:'g723',sem:3}];
  // Pick an existing graduation group, so validity depends on membership.
  const group=Object.keys(api.GROUPS).find(k=>api.GROUPS[k].block==='tn');
  s.added[0].group=group; const fixed=api.Store.fix(s); return !fixed.added.length || (api.GROUPS[fixed.added[0].group].block==='dc' && !!api.Store.notes?.length);
});
test('I09', I, 'Lịch dùng chuỗi số hợp lệ được chuyển thành số', {day:0,start:1,len:3},()=>{
  const s=api.Store.fresh(); s.schedule=[{course:'MTH00021',campus:'Nguyễn Văn Cừ',day:'0',start:'1',len:'3'}];
  const e=api.Store.fix(s).schedule[0]; return {day:e.day,start:e.start,len:e.len};
});
test('I10', I, 'Lịch có boolean day/start/len bị loại',0,()=>{
  const s=api.Store.fresh(); s.schedule=[{course:'MTH00021',campus:'Nguyễn Văn Cừ',day:false,start:true,len:3}];
  return api.Store.fix(s).schedule.length;
});
test('I11', I, 'Bản ghi môn dạng mảng không gây mất điểm khi lưu',6,()=>{
  const s=api.Store.fresh(); s.courses.MTH00021=[]; api.reset(s); score('MTH00021',6); api.persist(); api.reload();
  return state().courses.MTH00021?.score ?? null;
});

const Q='Mở rộng mô phỏng điểm';
test('Q01',Q,'Mục tiêu đến hết HK1 phải loại điểm thật của HK2',6,()=>{
  setup('MTH00021',6); state().courses.MTH00022={status:'done',score:10};
  const list=api.listCourses(state()).filter(c=>['MTH00021','MTH00022'].includes(c.id));
  return api.WHATIF.need(api.computeStats(state()),7,{scope:'semester',semester:'1',list,courses:state().courses}).x;
});
test('Q02',Q,'Lần cải thiện đang chờ điểm có thể nhập điểm dự kiến',true,()=>{
  setup('MTH00021',6); attempt('MTH00021','improve',2);
  return api.WHATIF.pending(api.listCourses(state()).find(c=>c.id==='MTH00021'),state().courses);
});
test('Q03',Q,'ĐTB HK cũ lấy điểm lịch sử của chính HK đó',6,()=>{
  setup('MTH00021',6); attempt('MTH00021','improve',2); score('MTH00021',8);
  return api.WHATIF.predict(api.computeStats(state()),{},api.listCourses(state()),state().courses,'1').termAvg10;
});
test('Q04',Q,'HK đang học chưa có điểm mới không lấy điểm HK cũ làm ĐTB HK mới',null,()=>{
  setup('MTH00021',6); attempt('MTH00021','improve',2);
  return api.WHATIF.predict(api.computeStats(state()),{},api.listCourses(state()),state().courses,'2').termAvg10;
});
test('Q05',Q,'Giả định điểm trượt giảm 4 xuống 2 phải thay điểm cũ trong ĐTB gồm môn rớt',2,()=>{
  setup('MTH00021',4);
  return api.WHATIF.predict(api.computeStats(state()),{MTH00021:2},api.listCourses(state()),state().courses).avgAll;
});
test('Q06',Q,'Mô phỏng chưa có dữ liệu phải hiển thị Chưa có điểm','Chưa có điểm',()=>{
  return api.WHATIF.predict(api.computeStats(state()),{},api.listCourses(state()),state().courses).rank;
});
test('Q07',Q,'Điểm trung bình 4.5 hiển thị Yếu','Yếu',()=>api.WHATIF.rank(4.5));


const ZG = { academic:'Tín chỉ và điểm trung bình mở rộng', graduation:'Cấu trúc CTĐT và môn còn thiếu', storage:'Lưu, xuất nhập và lỗi dữ liệu', whatif:'Mô phỏng điểm mở rộng' };
const round4 = v => v === null ? null : +v.toFixed(4);
const requiredAll = [...api.COURSES.filter(c=>c.type==='BB'),...Object.values(api.CATALOG).filter(c=>c.type==='BB')].filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i);
function addCourse(s,id,group,sem=1,value=7) { s.added.push({id,group,sem}); s.courses[id]={status:'done',score:value}; }
function fullState() {
 const s=api.Store.fresh(); api.COURSES.forEach(c=>s.courses[c.id]={status:'done',score:7});
 for(const id of api.GROUPS.g711.ids) addCourse(s,id,'g711');
 addCourse(s,'BAA00005','g712');
 for(const id of ['MTH00051','CHE00001','CHE00002','ENV00001']) addCourse(s,id,'g713');
 for(const id of ['CSC10102','CSC10104']) addCourse(s,id,'g7222',6);
 addCourse(s,'CSC10251','g723',8);
 for(const [key] of api.EXTRAS)s.extras[key]=true;
 return s;
}
const eligible = s => /<span class="badge ok">Đủ điều kiện<\/span>/.test(api.viewDash(s,api.computeStats(s)));
function removeAdded(s,id) { s.added=s.added.filter(c=>c.id!==id); delete s.courses[id]; }
function semFixture() {
 const s=api.Store.fresh();
 const data=[['MTH00021',2,6.5,[[1,3]]],['MTH00045',1,8],['CSC00009',1,7.25],['CSC10013',1,9],['BAA00101',1,7.5],['MTH00022',2,5],['MTH00035',2,4.95],['CSC10004',3,6,[[2,8.5]]],['MTH00044',3,4.94],['MTH00050',3,7],['CSC10003',3,10],['CSC10008',3,0,[[1,7]]],['CSC10009',4,6.4],['CSC10015',6,8.8,[[4,3.5],[5,4]]]];
 for(const [id,sem,value,h=[]] of data){
  if(!api.COURSES.some(c=>c.id===id))s.added.push({id,sem,group:'g711'}); else s.planSem[id]=sem;
  s.courses[id]={status:'done',score:value,...(h.length?{history:h.map(([sem,score])=>({sem,score,kind:'retake'}))}:{})};
 }
 return s;
}
function canonical(s) { const x=copy(s); delete x.savedAt; return x; }
function importText(text,readError=false){const t={id:'fileImport',dataset:{},files:[{content:text,readError}],value:'x'}; handlers.change({target:t});}

test('AC01',ZG.academic,'Dữ liệu trống: 0 TC, 0 mẫu số ĐTB',{tc:0,N:0},()=>{const s=api.computeStats(state());return{tc:s.tc,N:s.N};});
test('AC02',ZG.academic,'Trọng số 4 TC điểm 8 và 2 TC điểm 5',7,()=>{state().courses.MTH00021={status:'done',score:8};state().courses.CSC10009={status:'done',score:5};return api.computeStats(state()).avg10;});
test('AC03',ZG.academic,'Môn chưa đạt loại khỏi ĐTBTL, còn trong ĐTB',{avg:8,all:5.5,tc:4},()=>{state().courses.MTH00021={status:'done',score:8};state().courses.MTH00045={status:'done',score:3};const s=api.computeStats(state());return{avg:s.avg10,all:s.avgAll,tc:s.tc};});
for(const [id,raw,credits,value] of [['04',4.94,0,4.9],['05',4.95,4,5],['06',7.25,4,7.3],['07',0,0,0],['08',10,4,10]])test('AC'+id,ZG.academic,`Làm tròn/biên điểm ${raw}`,{tc:credits,official:value},()=>{setup('MTH00021',raw);return{tc:api.computeStats(state()).tc,official:api.Grade.best(state().courses.MTH00021)};});
test('AC09',ZG.academic,'Miễn không điểm: có TC, không vào mẫu số ĐTB',{tc:4,N:0},()=>{state().courses.MTH00021={status:'done',score:null};const s=api.computeStats(state());return{tc:s.tc,N:s.N};});
test('AC10',ZG.academic,'Bộ 6 HK: tính độc lập TC, ĐTBTL và ĐTB',{tc:45,N:45,sum:325.7,avg:7.2378,all:6.5151},()=>{api.reset(semFixture());const s=api.computeStats(state());return{tc:s.tc,N:s.N,sum:round4(s.S),avg:round4(s.avg10),all:round4(s.avgAll)};});
const termExpected=[[6.9435,7.7737],[6.25,7.0771],[5.58,7.1205],[4.4667,7.0854],[4,7.0854],[8.8,7.2378]];
termExpected.forEach(([avg,cum],i)=>test('AC'+(11+i),ZG.academic,`Bộ 6 HK: ĐTB và tích lũy đến HK${i+1}`,{avg,cum},()=>{api.reset(semFixture());const r=api.TermStats.compute(state()).rows.find(r=>r.sem===i+1);return{avg:round4(r.avg10),cum:round4(r.cumAvg10)};}));
for(const [i,x,label] of [[17,9,'Xuất sắc'],[18,8.99,'Giỏi'],[19,8,'Giỏi'],[20,7.99,'Khá'],[21,7,'Khá'],[22,6.99,'Trung bình'],[23,5,'Trung bình'],[24,4.99,'Yếu'],[25,4,'Yếu'],[26,3.99,'Kém']])test('AC'+i,ZG.academic,`Mốc xếp loại ${x}`,label,()=>api.WHATIF.rank(x));
test('AC27',ZG.academic,'Tín chỉ raw vượt khối: vẫn đủ 138 nhưng không cắt mẫu số điểm',{raw:142,tc:138,N:142},()=>{const s=fullState();addCourse(s,'CSC18101','g7222',7);api.reset(s);const a=api.computeStats(state());return{raw:a.tcRaw,tc:a.tc,N:a.N};});
test('AC28',ZG.academic,'Lưu thông tin môn đã đạt ngoài kế hoạch không làm mất TC',4,()=>{setup('MTH00021',8);api.setPlanMembership('MTH00021',false);return api.computeStats(state()).tc;});
test('AC29',ZG.academic,'HK sau không làm đổi tích lũy HK1',6,()=>{setup('MTH00021',6);state().courses.MTH00022={status:'done',score:10};return api.TermStats.compute(state()).rows.find(r=>r.sem===1).cumAvg10;});
test('AC30',ZG.academic,'Xếp loại dữ liệu rỗng khác điểm 0',true,()=>{const blank=api.WHATIF.predict(api.computeStats(state()),{},api.listCourses(state()),state().courses);state().courses.MTH00021={status:'done',score:0};const zero=api.WHATIF.predict(api.computeStats(state()),{},api.listCourses(state()),state().courses);return blank.rank==='Chưa có điểm'&&zero.avgAll===0;});

test('GR01',ZG.graduation,'Bộ đủ hợp lệ: 56/38/34/10 và đủ điều kiện phụ',true,()=>{api.reset(fullState());return eligible(state());});
for(const [i,c] of requiredAll.entries())test('BB'+String(i+1).padStart(2,'0'),ZG.graduation,`Báo đúng HP bắt buộc thiếu: ${c.id}`,true,()=>{const s=fullState();delete s.courses[c.id];api.reset(s);const h=api.viewDash(state(),api.computeStats(state()));return h.includes('Học phần bắt buộc chưa đạt: 1 HP')&&h.includes(c.name)&&h.includes('Chưa đủ điều kiện');});
const deficits=[['02','KHXH', ['BAA00005'],['BIO00001']],['03','Toán tự chọn',['MTH00051'],['PHY00001','BIO00001']],['04','KHTN',['CHE00001','CHE00002'],['MTH00052','MTH00053']],['05','Môi trường',['ENV00001'],['BIO00001']]];
for(const [id,name,remove,add]of deficits)test('GR'+id,ZG.graduation,`Đủ tổng nhưng thiếu nhóm con ${name}`,false,()=>{const s=fullState();remove.forEach(id=>removeAdded(s,id));add.forEach(id=>addCourse(s,id,'g713'));api.reset(s);return eligible(state());});
test('GR06',ZG.graduation,'Đủ 34 TC CN nhưng thiếu tối thiểu 16 TC nhóm 7.2.2.1',false,()=>{const s=fullState();['CSC15009','CSC16004','CSC18001','CSC18002'].forEach(id=>delete s.courses[id]);['CSC18101','CSC18102','CSC18103','CSC18104'].forEach(id=>addCourse(s,id,'g7222',6));api.reset(s);return eligible(state());});
test('GR07',ZG.graduation,'Tự chọn tự do không bù được nhóm 7.2.2.2 còn thiếu',false,()=>{const s=fullState();['CSC16004','CSC18001','CSC18002'].forEach(id=>delete s.courses[id]);['CSC10102','CSC10104'].forEach(id=>removeAdded(s,id));['CSC12002','CSC12003','CSC12004','CSC10121','CSC13006'].forEach(id=>addCourse(s,id,'g7223',6));api.reset(s);return eligible(state());});
for(const [id,ids,expect]of [['08',['CSC10252'],true],['09',['CSC10204','CSC18105'],true],['10',['CSC10204','CSC15012'],true],['11',['CSC10204','CSC16107'],true],['12',['CSC10204'],false],['13',['CSC18105'],false],['14',['CSC18105','CSC15012','CSC16107'],false]])test('GR'+id,ZG.graduation,`Phương án tốt nghiệp ${ids.join('+')}`,expect,()=>{const s=fullState();removeAdded(s,'CSC10251');ids.forEach(id=>addCourse(s,id,'g723',8));api.reset(s);return eligible(state());});
test('GR15',ZG.graduation,'Một khối thừa không che khối khác thiếu',false,()=>{const s=fullState();delete s.courses.CSC10004;addCourse(s,'MTH00052','g713');api.reset(s);return eligible(state());});
for(const [i,[key]]of api.EXTRAS.entries())test('EX'+(i+1),ZG.graduation,`Thiếu riêng điều kiện phụ ${key}`,false,()=>{const s=fullState();s.extras[key]=false;api.reset(s);return eligible(state());});
test('GR16',ZG.graduation,'BB chưa học bỏ khỏi kế hoạch vẫn phải báo thiếu',true,()=>{const s=fullState();delete s.courses.MTH00021;s.planExcluded.push('MTH00021');api.reset(s);return api.viewDash(state(),api.computeStats(state())).includes('Vi tích phân 1');});

for(const [id,value]of [['01',null],['02',[]],['03',{}],['04',{version:'K2026',courses:[]}],['05',{version:'OTHER',courses:{}}]])test('ST'+id,ZG.storage,'Từ chối đầu vào sai cấp gốc '+id,false,()=>!!api.Store.validate(value));
test('ST06',ZG.storage,'Nhập JSON hỏng giữ dữ liệu cũ',true,()=>{setup('MTH00021',8);const before=copy(state());importText('{broken');return JSON.stringify(before)===JSON.stringify(state());});
test('ST07',ZG.storage,'Nhập courses=[] bị từ chối và giữ dữ liệu cũ',8,()=>{setup('MTH00021',8);importText(JSON.stringify({version:'K2026',courses:[]}));return state().courses.MTH00021?.score??null;});
test('ST08',ZG.storage,'Lưu/tải đầy đủ trường và giá trị 0, false, null',true,()=>{const s=fullState();s.courses.MTH00021.score=0;s.courses.MTH00045.score=null;s.extras.gdtc1=false;s.planSem.MTH00021=9;s.semCount=10;s.planExcluded=['MTH00022'];s.schedule=[{course:'MTH00021',campus:'Nguyễn Văn Cừ',day:0,start:1,len:3,type:'lt'}];api.Store.saveScenario(s,{name:'Kịch bản tiếng Việt',target:8,scope:'semester',sem:9,assumed:{MTH00021:0}});api.reset(s);const before=canonical(state());api.persist();api.reload();return JSON.stringify(before)===JSON.stringify(canonical(state()));});
test('ST09',ZG.storage,'Export tạo JSON chứa đúng toàn bộ trạng thái',true,()=>{api.reset(fullState());api.doExport();const d=JSON.parse(context.lastBlob.parts.join(''));return context.downloadClicked&&JSON.stringify(canonical(d))===JSON.stringify(canonical(state()));});
test('ST10',ZG.storage,'Nhập thay thế không giữ lại dữ liệu dư từ bộ cũ',true,()=>{setup('MTH00021',8);const s=api.Store.fresh();s.courses.MTH00045={status:'done',score:7};importText(JSON.stringify(s));return !state().courses.MTH00021&&state().courses.MTH00045.score===7;});
test('ST11',ZG.storage,'Nhập hợp lệ rồi tải lại vẫn giữ dữ liệu',true,()=>{const s=fullState();importText(JSON.stringify(s));const before=canonical(state());api.reload();return JSON.stringify(before)===JSON.stringify(canonical(state()));});
test('ST12',ZG.storage,'Lỗi ghi phải được thông báo thay vì nuốt lỗi',true,()=>{setup('MTH00021',6);context.writeError=true;let signalled=false;try{const out=api.Store.save(state());signalled=out===false||out?.ok===false;}catch(e){signalled=true;}finally{context.writeError=false;}return signalled||/lỗi|không.*lưu|thất bại/i.test(elements.get('#toast')?.textContent||'');});
test('ST13',ZG.storage,'Nhập khi ghi thất bại không được báo thành công',false,()=>{context.writeError=true;const s=api.Store.fresh();s.courses.MTH00021={status:'done',score:9};try{importText(JSON.stringify(s));return /Đã nhập dữ liệu/.test(elements.get('#toast')?.textContent||'');}finally{context.writeError=false;}});
test('ST14',ZG.storage,'Hai tab: tab cũ đóng không ghi đè điểm mới',8,()=>{const mem=new Map();const a=boot({memory:mem});a.api.state.courses.MTH00021={status:'done',score:6};a.api.persist();const b=boot({memory:mem});a.handlers.change({target:{dataset:{sc:'MTH00021'},value:'8'}});b.windowHandlers.beforeunload();return JSON.parse(mem.get('k2026-progress')).courses.MTH00021.score;});
test('ST15',ZG.storage,'Dữ liệu lưu hỏng: không tự ghi đè bản cần phục hồi khi đóng',true,()=>{const mem=new Map([['k2026-progress','{broken-keep-for-recovery']]);const a=boot({memory:mem});a.windowHandlers.beforeunload();return mem.get('k2026-progress')==='{broken-keep-for-recovery'||/lỗi|không|hỏng/i.test(a.elements.get('#toast')?.textContent||'');});
test('ST16',ZG.storage,'Điều kiện phụ chuỗi false không được coi là đã đạt',false,()=>{const s=fullState();for(const [key]of api.EXTRAS)s.extras[key]='false';api.reset(s);return eligible(state());});
test('ST17',ZG.storage,'Học kỳ boolean trong lịch sử bị loại',0,()=>{const s=api.Store.fresh();s.planSem.MTH00021=3;s.courses.MTH00021={status:'retake',score:null,history:[{score:6,sem:true}]};return api.Store.fix(s).courses.MTH00021.history?.length||0;});
test('ST18',ZG.storage,'Hủy chọn file không đổi dữ liệu',true,()=>{setup('MTH00021',8);const before=JSON.stringify(state());handlers.change({target:{id:'fileImport',dataset:{},files:[],value:''}});return before===JSON.stringify(state());});
test('ST19',ZG.storage,'Lỗi đọc tệp có phản hồi rõ ràng',true,()=>{elements.get('#toast').textContent='';importText('',true);return /lỗi|không|thất bại/i.test(elements.get('#toast')?.textContent||'');});
test('ST20',ZG.storage,'Mở dữ liệu localStorage cũ bị loại lịch phải báo cho người dùng',true,()=>{const s=api.Store.fresh();s.schedule=[{course:'MTH00021',campus:'Linh Trung',day:0,start:3.5,len:2}];const a=boot({memory:new Map([['k2026-progress',JSON.stringify(s)]])});return /lưu ý|bỏ|không hợp lệ|kiểm tra lại/i.test(a.elements.get('#toast')?.textContent||'');});

test('WF01',ZG.whatif,'Cải thiện 6 → giả định 8: thay đóng góp cũ, không cộng đôi',{avg:8,tc:4},()=>{setup('MTH00021',6);attempt('MTH00021','improve',2);const p=api.WHATIF.predict(api.computeStats(state()),{MTH00021:8},api.listCourses(state()),state().courses);return{avg:p.avg,tc:p.tc};});
test('WF02',ZG.whatif,'Cải thiện 6 → giả định 3: mất TC đạt, ĐTB gồm rớt là 3',{tc:0,all:3},()=>{setup('MTH00021',6);attempt('MTH00021','improve',2);const p=api.WHATIF.predict(api.computeStats(state()),{MTH00021:3},api.listCourses(state()),state().courses);return{tc:p.tc,all:p.avgAll};});
test('WF03',ZG.whatif,'Mô phỏng không thay dữ liệu thật',true,()=>{setup('MTH00021',3);const before=JSON.stringify(state());api.WHATIF.predict(api.computeStats(state()),{MTH00021:9},api.listCourses(state()),state().courses);return before===JSON.stringify(state());});
test('WF04',ZG.whatif,'Điểm giả định boolean bị loại',0,()=>{const p=api.WHATIF.predict(api.computeStats(state()),{MTH00021:true},api.listCourses(state()),state().courses);return p.tc;});
test('WF05',ZG.whatif,'Không có HK được chọn: yêu cầu chọn kỳ','select-term',()=>api.WHATIF.need(api.computeStats(state()),7,{scope:'semester',list:api.listCourses(state()),courses:state().courses}).status);
test('WF06',ZG.whatif,'Điểm giả định kỳ sau không tác động mục tiêu HK1',true,()=>{setup('MTH00021',6);const list=api.listCourses(state());const opts={scope:'semester',semester:'1',list,courses:state().courses};const a=api.WHATIF.need(api.computeStats(state()),7,opts);const b=api.WHATIF.need(api.computeStats(state()),7,{...opts,assumed:{MTH00022:10}});return a.x===b.x&&a.R===b.R;});
test('WF07',ZG.whatif,'Mục tiêu bất khả thi được đánh dấu',true,()=>{const s=fullState();for(const r of Object.values(s.courses))r.score=5;api.reset(s);return api.WHATIF.need(api.computeStats(state()),9,{list:api.listCourses(state()),courses:state().courses}).status==='impossible';});
test('WF08',ZG.whatif,'Dữ liệu đủ đạt mục tiêu: còn lại 0 TC',{R:0,done:true},()=>{api.reset(fullState());const p=api.WHATIF.need(api.computeStats(state()),7,{list:api.listCourses(state()),courses:state().courses});return{R:p.R,done:p.done};});

const fixtures = { full:fullState(), semester:semFixture() };
const noSocial=fullState();removeAdded(noSocial,'BAA00005');addCourse(noSocial,'BIO00001','g713');fixtures['missing-social']=noSocial;
const badGrad=fullState();removeAdded(badGrad,'CSC10251');['CSC18105','CSC15012','CSC16107'].forEach(id=>addCourse(badGrad,id,'g723',8));fixtures['invalid-graduation']=badGrad;
const improve=api.Store.fresh();improve.planSem.MTH00021=2;improve.courses.MTH00021={status:'improve',score:null,history:[{sem:1,score:6,kind:'improve'}]};fixtures.improve=improve;
for(const [name,value]of Object.entries(fixtures))fs.writeFileSync(path.join(outputRoot,`fixture-${name}.json`),JSON.stringify(value,null,2));

// Browser observations are stored separately, so VM outcomes are reproducible.

const summary = Object.values(results.reduce((groups, result) => {
  const item = groups[result.group] ||= { group: result.group, passed: 0, failed: 0, total: 0 };
  item.total++; item[result.status === 'PASS' ? 'passed' : 'failed']++;
  return groups;
}, {})).map(item => ({ ...item, percent: Math.round(item.passed / item.total * 1000) / 10 }));
const report = {
  date: '2026-11-29', archive: label === 'new' ? 'k2026-v6-final.zip (29-11 r2)' : 'k2026-final/ma-nguon (previous)',
  sha256: label === 'new' ? 'C09681CEE6FD4593E32C0D55517B3E6095F54586C3D3623CB6CF2A8B4CE46F0D' : 'previous outer ZIP unavailable; retained source verified against nested ZIP',
  methodology: 'Domain functions and controller change/status flows run from unmodified ZIP source in Node VM. DOM and native dialogs are mocked. Browser checks reported separately. Percent is passed/total scenarios in this audit, not official hidden-test coverage.',
  summary, results
};
fs.writeFileSync(path.join(outputRoot, `tests-${label}.json`), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(outputRoot, `tests-${label}.txt`), [
  'KIEM THU k2026-v6-final r2 — 29/11/2026', report.methodology, '',
  ...summary.map(s => `${s.group}: ${s.passed}/${s.total} (${s.percent}%)`), '',
  ...results.flatMap(r => [`${r.id} ${r.status} — ${r.name}`, `Expected: ${JSON.stringify(r.expected)}`, `Actual: ${JSON.stringify(r.actual)}`, ''])
].join('\n'));
console.log(JSON.stringify(summary, null, 2));
console.log(`TOTAL ${results.filter(r => r.status === 'PASS').length}/${results.length}`);
console.log('FAILURES ' + results.filter(r => r.status === 'FAIL').map(r => r.id).join(', '));
