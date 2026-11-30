from pathlib import Path
import json,difflib
r=Path(r'D:\bt cpp & python\Web-app-quan-li-hoc-tap'); w=r/'work'/'review-k2026-final-20261129'
s=(r/'work'/'audit-comparison.cjs').read_text(encoding='utf-8-sig')
s=s.replace("const outputRoot = path.resolve('outputs');", "const outputRoot = path.join(__dirname, 'results');")
s=s.replace('function boot() {','function boot(options = {}) {')
s=s.replace('const memory = new Map();','const memory = options.memory || new Map();\n  const windowHandlers = {};')
s=s.replace('getItem(key) { return memory.get(key) || null; },','getItem(key) { if(context.readError) throw new Error("SecurityError"); return memory.get(key) ?? null; },')
s=s.replace('setItem(key, value) { memory.set(key, value); }','setItem(key, value) { if(context.writeError) throw new Error("QuotaExceededError"); memory.set(key, value); }')
s=s.replace('console, Date, URL, Blob,', '''console, Date,
    URL: { createObjectURL(blob) { context.lastBlob = blob; return 'blob:audit'; }, revokeObjectURL() {} },
    Blob: class { constructor(parts, options) { this.parts = parts; this.type = options?.type; } },
    FileReader: class { readAsText(file) { if(file.readError) { this.onerror?.({}); return; } this.result = file.content; this.onload?.({}); } },''')
s=s.replace('window: { addEventListener() {} },','window: { addEventListener(type, callback) { windowHandlers[type] = callback; } },')
s=s.replace("querySelectorAll() { return []; }, createElement: element,", "querySelectorAll() { return []; }, createElement() { const e = element(); e.click = () => { context.downloadClicked = true; }; return e; },")
s=s.replace('Store, Grade, Plan, TermStats, COURSES, CATALOG, GROUPS, CAMPUS,','Store, Grade, Plan, TermStats, COURSES, CATALOG, GROUPS, CAMPUS, EXTRAS, viewDash, viewWhatif, viewData, viewGpaTerms, doExport,')
s=s.replace('return { context, api: context.api, handlers, elements };','return { context, api: context.api, handlers, elements, memory, windowHandlers };')
s=s.replace('const { context, api, handlers, elements } = boot();','const { context, api, handlers, elements, memory, windowHandlers } = boot();')
s=s.replace('context.confirmAnswer = true;\n  try {','context.confirmAnswer = true; context.writeError = false; context.readError = false;\n  try {')
s=s.replace("return e?.campus==='Linh Trung' || !!fixed.migrationWarnings?.length;", "return e?.campus==='Linh Trung' || !!fixed.migrationWarnings?.length || (!!e?.migrated && !!api.Store.notes?.length);")
s=s.replace('return fixed.schedule.length===1 || !!fixed.migrationWarnings?.length;', 'return fixed.schedule.length===1 || !!fixed.migrationWarnings?.length || !!api.Store.notes?.length;')
s=s.replace("test('I08', I, 'Nhập môn tự chọn với nhóm kiến thức sai bị loại',0,()=>{", "test('I08', I, 'Môn sai nhóm bị loại hoặc sửa về đúng khối kèm ghi chú',true,()=>{")
s=s.replace('s.added[0].group=group; return api.Store.fix(s).added.length;', "s.added[0].group=group; const fixed=api.Store.fix(s); return !fixed.added.length || (api.GROUPS[fixed.added[0].group].block==='dc' && !!api.Store.notes?.length);")
extra = r'''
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
'''
s=s.replace('// Browser observations are stored separately, so VM outcomes are reproducible.',extra+'\n// Browser observations are stored separately, so VM outcomes are reproducible.')
s=s.replace("date: '2026-11-28'", "date: '2026-11-29'")
s=s.replace("archive: label === 'final' ? 'k2026-v6-final.zip' : 'previously verified extracted v6',", "archive: label === 'new' ? 'k2026-final.zip' : 'k2026-v6-final.zip',")
s=s.replace("sha256: label === 'final' ? '761d14541f604ad3c49342c5b176274491b2349c1c5f51f20d819e242a3b3157' : 'baseline verified against original ZIP in preceding audit',", "sha256: label === 'new' ? '572895470F7C86FDAF208A9DD1628F6B88453CF827E7A5566B54503B348F4DD9' : '761D14541F604AD3C49342C5B176274491B2349C1C5F51F20D819E242A3B3157',")
(w/'audit-expanded.cjs').write_text(s,encoding='utf-8')
# A reviewable record of criterion changes, written before execution.
criteria={
 'date':'2026-11-29','basis':'80 tình huống cũ; mở rộng tín chỉ/ĐTB, CTĐT, lưu dữ liệu và mô phỏng',
 'amendments':[
 {'ids':['I05','I06'],'reason':'Chấp nhận cảnh báo/đánh dấu chuyển đổi qua Store.notes và migrated nếu người dùng được biết; không buộc tên thuộc tính migrationWarnings.'},
 {'ids':['I08'],'reason':'Chấp nhận loại bỏ hoặc sửa về đúng khối kèm ghi chú; không buộc loại bỏ duy nhất.'},
 {'ids':['AC01-AC30','BB01-BB23','GR01-GR16','EX1-EX4'],'reason':'Bổ sung công thức độc lập, từng môn BB, nhóm con và phương án tốt nghiệp.'},
 {'ids':['ST01-ST20'],'reason':'Bổ sung nhập/xuất, toàn vẹn dữ liệu, lỗi ghi, đa tab, dữ liệu hỏng và kiểu dữ liệu.'},
 {'ids':['WF01-WF08'],'reason':'Kiểm tra điểm thay thế, dữ liệu bất biến, phạm vi thời gian và mục tiêu bất khả thi.'}
 ],
 'sources':{
 'QD1175':'https://www.fit.hcmus.edu.vn/vn/LinkClick.aspx?fileticket=0aFsa6RyXKQ%3D&mid=787&tabid=346',
 'CTDT2025':'https://hcmus.edu.vn/wp-content/uploads/2026/04/CTDT-TTNT-2025.pdf',
 'Unicode':'https://www.unicode.org/reports/tr15/',
 'OWASP':'https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html',
 'WebStorage':'https://html.spec.whatwg.org/multipage/webstorage.html',
 'MDN':'https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage',
 'ISTQB':'https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf'
 },
 'limits':'Đây là ca biên do đợt kiểm nghiệm xây dựng; không phải bộ testcase ẩn chính thức. Tách VM và trình duyệt; ca chưa chạy không tính đạt.'
}
(w/'criteria-revised.json').write_text(json.dumps(criteria,ensure_ascii=False,indent=2),encoding='utf-8')
diff=[]
for rel in ['css/style.css','js/app.js','js/gpa.js','js/grading.js','js/storage.js','js/views.js','sw.js']:
 old=(w/'old'/rel).read_text(encoding='utf-8-sig').splitlines(True)
 new=(w/'new'/'k2026-final'/'ma-nguon'/rel).read_text(encoding='utf-8-sig').splitlines(True)
 diff.extend(difflib.unified_diff(old,new,fromfile='old/'+rel,tofile='new/'+rel))
(w/'source.diff').write_text(''.join(diff),encoding='utf-8')
print('Prepared audit-expanded.cjs and criteria-revised.json on D drive')