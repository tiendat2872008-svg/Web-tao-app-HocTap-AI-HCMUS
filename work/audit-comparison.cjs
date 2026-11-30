const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const sourceRoot = path.resolve(process.argv[2] || 'work/review-final');
const label = process.argv[3] || 'final';
const outputRoot = path.resolve('outputs');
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

function boot() {
  const handlers = {};
  const elements = new Map();
  const memory = new Map();
  const context = vm.createContext({
    console, Date, URL, Blob,
    setTimeout() { return 1; }, clearTimeout() {},
    location: { hash: '' },
    localStorage: {
      getItem(key) { return memory.get(key) || null; },
      setItem(key, value) { memory.set(key, value); }
    },
    prompt() { return context.promptAnswer; },
    confirm() { return context.confirmAnswer; },
    promptAnswer: null, confirmAnswer: true,
    window: { addEventListener() {} },
    document: {
      documentElement: { dataset: {} }, body: element(),
      querySelector(selector) {
        if (!elements.has(selector)) elements.set(selector, element());
        return elements.get(selector);
      },
      querySelectorAll() { return []; }, createElement: element,
      addEventListener(type, callback) { handlers[type] = callback; }
    }
  });
  for (const file of ['data', 'catalog', 'grading', 'gpa', 'storage', 'views', 'app']) {
    vm.runInContext(fs.readFileSync(path.join(sourceRoot, `js/${file}.js`), 'utf8'), context, { filename: `${file}.js` });
  }
  vm.runInContext(`
    render = () => {};
    globalThis.api = {
      Store, Grade, Plan, TermStats, COURSES, CATALOG, GROUPS, CAMPUS,
      listCourses, matchQ, modalTable, modalIds, viewCourses, viewSchedule,
      setStatus, moveCourse, setPlanMembership, computeStats, Sched, viewModal, WHATIF, IMPROVE, doUndo,
      ...(typeof Again !== "undefined" ? { Again, AG, confirmAgainDialog, closeAgainDialog, studyAgain, doUndo } : {}),
      get state() { return S; },
      reset(value) { S = Store.fix(value || Store.fresh()); if (typeof AG !== "undefined") AG.open = false; M.open = false; },
      reload() { S = Store.load(); }, persist
    };
  `, context);
  return { context, api: context.api, handlers, elements };
}

const { context, api, handlers, elements } = boot();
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
  context.confirmAnswer = true;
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
  return e?.campus==='Linh Trung' || !!fixed.migrationWarnings?.length;
});
test('I06', I, 'Lịch cũ Linh Trung tiết 3.5 có cơ chế lưu giữ hoặc báo cáo mục bị loại',true,()=>{
  const s=api.Store.fresh(); s.schedule=[{course:'MTH00021',campus:'Linh Trung',day:0,start:3.5,len:2}];
  const fixed=api.Store.fix(s);
  return fixed.schedule.length===1 || !!fixed.migrationWarnings?.length;
});
test('I07', I, 'Nhập lịch có mã học phần lạ bị loại',0,()=>{
  const s=api.Store.fresh(); s.schedule=[{course:'KHONG_CO_MON_NAY',campus:'Nguyễn Văn Cừ',day:0,start:1,len:3}];
  return api.Store.fix(s).schedule.length;
});
test('I08', I, 'Nhập môn tự chọn với nhóm kiến thức sai bị loại',0,()=>{
  const s=api.Store.fresh(); s.added=[{id:'MTH00051',group:'g723',sem:3}];
  // Pick an existing graduation group, so validity depends on membership.
  const group=Object.keys(api.GROUPS).find(k=>api.GROUPS[k].block==='tn');
  s.added[0].group=group; return api.Store.fix(s).added.length;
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

// Browser observations are stored separately, so VM outcomes are reproducible.

const summary = Object.values(results.reduce((groups, result) => {
  const item = groups[result.group] ||= { group: result.group, passed: 0, failed: 0, total: 0 };
  item.total++; item[result.status === 'PASS' ? 'passed' : 'failed']++;
  return groups;
}, {})).map(item => ({ ...item, percent: Math.round(item.passed / item.total * 1000) / 10 }));
const report = {
  date: '2026-11-28', archive: label === 'final' ? 'k2026-v6-final.zip' : 'previously verified extracted v6',
  sha256: label === 'final' ? '761d14541f604ad3c49342c5b176274491b2349c1c5f51f20d819e242a3b3157' : 'baseline verified against original ZIP in preceding audit',
  methodology: 'Domain functions and controller change/status flows run from unmodified ZIP source in Node VM. DOM and native dialogs are mocked. Browser checks reported separately. Percent is passed/total scenarios in this audit, not official hidden-test coverage.',
  summary, results
};
fs.writeFileSync(path.join(outputRoot, `tests-${label}.json`), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(outputRoot, `tests-${label}.txt`), [
  'KIEM THU k2026-v6 — 28/11/2026', report.methodology, '',
  ...summary.map(s => `${s.group}: ${s.passed}/${s.total} (${s.percent}%)`), '',
  ...results.flatMap(r => [`${r.id} ${r.status} — ${r.name}`, `Expected: ${JSON.stringify(r.expected)}`, `Actual: ${JSON.stringify(r.actual)}`, ''])
].join('\n'));
console.log(JSON.stringify(summary, null, 2));
console.log(`TOTAL ${results.filter(r => r.status === 'PASS').length}/${results.length}`);
console.log('FAILURES ' + results.filter(r => r.status === 'FAIL').map(r => r.id).join(', '));
