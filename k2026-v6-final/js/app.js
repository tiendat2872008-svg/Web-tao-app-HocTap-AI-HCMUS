// Điều phối: state, tab, sự kiện, lưu tự động
let S = Store.load();
const startNotes = Store.notes.slice(), startIssue = Store.loadIssue;   // báo cho người dùng sau lần render đầu
const F = { q: '', sem: '', block: '' };            // bộ lọc CN-01
const W = { target: 7, assumed: {}, sem: '', scope: 'graduation', selectedScenario: '', scenarioName: '', shareOpen: false, semTouched: false }; // sandbox CN-07
// Mặc định mô phỏng theo học kỳ đang học; giữ lựa chọn của người dùng khi họ đã tự đổi học kỳ / thời điểm
const defaultSem = () => { if (W.semTouched) return; W.sem = currentSem(S); W.scope = W.sem === '' ? 'graduation' : 'semester'; };
const M = { open: false, sem: 0, group: '', sub: '', q: '' }; // cửa sổ "Thêm học phần" (không lưu)
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const TABS = ['dash', 'courses', 'schedule', 'whatif', 'data'];
const tabFromHash = () => { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {} return TABS.includes(h) ? h : 'dash'; };   // # lạ / sai mã hóa → tab Tiến độ
let tab = tabFromHash();
const $ = s => document.querySelector(s);
// Thông báo nhỏ; khi có `undo` thì kèm nút "Hoàn tác" (giữ 6 giây)
let toastTimer = null, undoSnap = null;
const toast = (t, undo, ms) => {
  const e = $('#toast'); clearTimeout(toastTimer);
  if (!undo) undoSnap = null;
  e.textContent = t;
  if (undo) e.insertAdjacentHTML('beforeend', ' <button type="button" id="toastUndo">Hoàn tác</button>');
  e.classList.toggle('act', !!undo); e.classList.add('on');
  toastTimer = setTimeout(() => { e.classList.remove('on', 'act'); undoSnap = null; }, ms || (undo ? 6000 : 1800));
};
// Thao tác xóa có thể hoàn tác: chụp lại dữ liệu trước khi xóa, bấm "Hoàn tác" để khôi phục
const undoable = (msg, fn) => { const snap = JSON.stringify(S); fn(); persist(); render(); undoSnap = snap; toast(msg, true); };
const doUndo = () => { if (!undoSnap) return; S = Store.fix(JSON.parse(undoSnap)); undoSnap = null; persist(); render(); toast('Đã hoàn tác'); };
// Lưu ngay sau mỗi thao tác. Ghi thất bại (bộ nhớ đầy / bị chặn) → báo rõ, gợi ý tải file sao lưu; không im lặng.
let saveFailed = false;
const persist = () => {
  const ok = Store.save(S);
  if (!ok && !saveFailed) toast('KHÔNG lưu được vào trình duyệt (bộ nhớ đầy hoặc bị chặn). Thay đổi chỉ còn trong trang này — hãy tải file .json ở tab Dữ liệu & Cấu hình.', false, 10000);
  saveFailed = !ok; return ok;
};

// ---- Danh sách trạng thái tự vẽ (có chấm màu) ----
let stBtn = null;
const stMenu = () => $('#stmenu') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'stmenu', role: 'listbox' }));
function closeStMenu(refocus) {
  const m = $('#stmenu'); if (m) m.classList.remove('open');
  if (stBtn) { stBtn.setAttribute('aria-expanded', 'false'); if (refocus && stBtn.isConnected) stBtn.focus({ preventScroll: true }); }
  stBtn = null;
}
function openStMenu(btn) {
  closeStMenu(); stBtn = btn; btn.setAttribute('aria-expanded', 'true');
  const cur = (rec(btn.dataset.stbtn).status) || '', m = stMenu();
  m.innerHTML = STATUSES.map(([v, l, k]) => `<button type="button" role="option" class="stopt st-${k}${v === cur ? ' sel' : ''}" data-stopt="${v}"><span class="dot"></span>${l}</button>`).join('');
  const r = btn.getBoundingClientRect();
  m.style.minWidth = Math.max(r.width, 170) + 'px'; m.style.left = r.left + 'px'; m.style.top = '0'; m.classList.add('open');
  const h = m.offsetHeight, below = innerHeight - r.bottom;
  m.style.top = (below >= h + 8 ? r.bottom + 4 : Math.max(8, r.top - h - 4)) + 'px';
  (m.querySelector('.sel') || m.firstElementChild).focus({ preventScroll: true });
}
// Đặt học phần vào học kỳ sem (học phần cố định → planSem, học phần tự thêm → added[].sem)
function placeCourse(id, sem) {
  const course = listCourses(S).find(c => c.id === id);
  if (!course) return;
  S.planExcluded = (S.planExcluded || []).filter(x => x !== id);   // lần học mới luôn nằm trong kế hoạch
  if (course.added) { const item = S.added.find(a => a.id === id); if (item) item.sem = sem; }
  else { const original = COURSES.find(c => c.id === id); if (original && original.sem === sem) delete S.planSem[id]; else S.planSem[id] = sem; }
}
const ATTEMPT = { retake: 'học lại', improve: 'học cải thiện' };
// Lần học hiện tại phải ở SAU học kỳ của lần học trước gần nhất (tránh 2 lần học cùng kỳ → đếm trùng TC)
const lastPastSem = id => Math.max(0, ...((S.courses[id] && S.courses[id].history) || []).map(h => +h.sem || 0));
const semTooEarly = (id, next) => {
  const m = lastPastSem(id); if (!m || next > m) return false;
  render(); toast(`${id} đã học ở ${semShort(m)}: lần học hiện tại phải sau ${semShort(m)}`); return true;
};
// Khối lượng mỗi học kỳ tối đa PLAN_LIMITS.maximum TC (không kể Anh văn/Thể dục): chặn thêm / chuyển môn làm vượt
const overMsg = (c, sem, now) => `${semName(sem)} đã có ${now} TC; thêm ${c.id} (${c.tc} TC) sẽ vượt tối đa ${semMax(sem)} TC/${isSummer(sem) ? 'học kỳ hè' : 'học kỳ'}`;
const tooHeavy = (c, sem) => {
  const now = Plan.overMax(S, c, sem); if (now < 0) return false;
  render(); toast(overMsg(c, sem, now), false, 6000); return true;
};
const seqStop = msg => { if (!msg) return false; render(); toast(msg, false, 5000); return true; };   // chưa học học phần trước (Anh văn, Thể dục)
function setStatus(id, v) {
  const r = rec(id), course = listCourses(S).find(c => c.id === id), best = Grade.best(r);
  closeStMenu();
  if (v && course && seqStop(Seq.block(S, id, course.sem))) return;
  // Phân biệt: F → Học lại; đã đạt → Học cải thiện
  if (ATTEMPT[v] && best !== null) {
    if (v === 'improve' && best < PASS) { v = 'retake'; toast(`Điểm dưới ${PASS.toFixed(1)} → bắt buộc Học lại`); }
    else if (v === 'retake' && best >= PASS) { v = 'improve'; toast('Môn đã đạt → chuyển thành Học cải thiện'); }
  }
  if (ATTEMPT[v] && Grade.hasCurrent(r) && course) {
    // Bắt đầu lần học mới: mở hộp giữa màn hình để nhập học kỳ học lại / cải thiện
    return openAgainDialog(id, v);
  } else if (v === '' && !Grade.hasCurrent(r) && r.history && r.history.length) {
    // Về "Chưa học" khi đang có lần học mới chưa có điểm → hỏi có hủy lần học đó không
    if (confirm('Hủy lần học lại / cải thiện này và khôi phục điểm lần trước?')) {
      const h = r.history.pop(); r.score = h.score; v = 'done';
      if (!r.history.length) delete r.history;
      placeCourse(id, h.sem);
    } else {   // Hủy → giữ nguyên trạng thái và tín chỉ
      render(); const b = document.querySelector(`[data-stbtn="${id}"]`); if (b) b.focus({ preventScroll: true }); return;
    }
  }
  r.status = v; persist(); render();
  const b = document.querySelector(`[data-stbtn="${id}"]`); if (b) b.focus({ preventScroll: true });
}

// ---- Hộp nhập học kỳ học lại / cải thiện ----
const AG = { open: false, id: '', kind: '' };
function openAgainDialog(id, kind) {
  AG.open = true; AG.id = id; AG.kind = kind; render();
  const i = $('#agSem'); if (i) i.focus();
}
function closeAgainDialog() {
  const id = AG.id; AG.open = false; render();
  const b = document.querySelector(`[data-stbtn="${id}"]`); if (b) b.focus({ preventScroll: true });
}
function confirmAgainDialog() {
  const r = rec(AG.id), course = listCourses(S).find(c => c.id === AG.id), v = AG.kind, raw = $('#agSem').value, next = Number(raw);
  if (!course) return closeAgainDialog();
  if (raw === '' || !validSem(next) || next <= course.sem) { $('#agErr').textContent = `Học kỳ không hợp lệ: chọn học kỳ sau ${semShort(course.sem)}.`; return; }
  const now = Plan.overMax(S, course, next);
  if (now >= 0) { $('#agErr').textContent = overMsg(course, next, now) + '. Chọn học kỳ khác.'; return; }
  AG.open = false;
  undoable(`Đã chuyển ${course.id} sang ${semShort(next)} để ${ATTEMPT[v]}. Nhập điểm lần mới khi có.`, () => {
    r.history = [...(r.history || []), { score: r.score, sem: course.sem, kind: v }];
    r.score = null; r.status = v;
    if (Math.floor(next) > semCount(S)) S.semCount = Math.floor(next);   // hè năm k cần hiện đủ HK2k
    placeCourse(AG.id, next);
  });
}

// ---- Hộp chứng chỉ chuẩn ngoại ngữ đầu ra (ô Ngoại ngữ ở Dashboard) ----
// LG.d = bản nháp đang nhập; chỉ ghi vào S.lang khi bấm Lưu
const LG = { open: false, d: {} };
function openLang() { LG.open = true; LG.d = S.lang ? { ...S.lang } : { cert: '' }; render(); const x = $('#lgCert'); if (x) x.focus(); }
function closeLang() { LG.open = false; render(); const b = $('[data-lang-open]'); if (b) b.focus({ preventScroll: true }); }
function refreshLangResult() {
  const r = Lang.check(LG.d), box = $('#lgResult'); if (!box) return;
  box.className = 'lang-result' + (r.done ? (r.ok ? ' ok' : ' no') : ''); box.innerHTML = langResult(r);
}
// Ngày cấp gồm 3 ô dd / mm / yyyy: chỉ nhận chữ số; gõ đủ một ô thì sang ô kế tiếp; rời ô thì 5 → 05
const langDates = () => [...document.querySelectorAll('[data-lang-d]')];
const focusPart = x => { if (x) { x.focus(); x.select(); } };
function setLangDate(t, leave, deleting) {
  const i = +t.dataset.langD, [, len, , max] = Lang.DATE_PARTS[i];
  let v = t.value.replace(/\D/g, '');
  if (len === 2 && v.length === 1 && v !== '0' && (leave || (!deleting && +v > max))) v = '0' + v;   // tháng 8 → 08
  if (v !== t.value) t.value = v;
  LG.d.date = Lang.joinDate(langDates().map(x => x.value)); refreshLangResult();
  if (!leave && !deleting && v.length === len) focusPart(langDates()[i + 1]);
}
function saveLang() {
  const c = LANG_CERTS[LG.d.cert], r = Lang.check(LG.d);
  if (!r.done) { refreshLangResult(); const box = $('#lgResult'); if (box) { box.classList.add('shake'); setTimeout(() => box.classList.remove('shake'), 400); } return; }
  const clean = { cert: LG.d.cert }; c.fields.forEach(f => { clean[f.k] = +LG.d[f.k]; });
  if (LG.d.date) clean.date = LG.d.date;
  LG.open = false;
  undoable(`Đã lưu chứng chỉ ${Lang.short(clean)} — ${r.ok ? 'Đạt chuẩn ngoại ngữ' : 'chưa đạt chuẩn'}`, () => { S.lang = clean; S.extras.ngoai = r.ok; });
}
const clearLang = () => { LG.open = false; undoable('Đã xóa chứng chỉ ngoại ngữ', () => { delete S.lang; S.extras.ngoai = false; }); };

function render() {
  closeStMenu(); defaultSem();
  const st = computeStats(S);
  document.documentElement.dataset.theme = S.theme;
  // Cảnh báo cố định khi lần lưu gần nhất thất bại (không để toast khác che mất)
  let sw = $('#saveWarn');
  if (saveFailed && !sw) { sw = Object.assign(document.createElement('div'), { id: 'saveWarn' }); sw.setAttribute('role', 'alert'); $('main').prepend(sw); }
  if (sw) { sw.hidden = !saveFailed; sw.textContent = 'Chưa lưu được vào trình duyệt (bộ nhớ đầy hoặc bị chặn). Hãy tải file .json ở tab Dữ liệu & Cấu hình để giữ dữ liệu.'; }
  $('#tab-dash').innerHTML = viewDash(S, st) + viewGpaTerms(S);
  $('#tab-courses').innerHTML = viewCourses(S, F);
  $('#tab-schedule').innerHTML = viewSchedule(S);
  $('#tab-whatif').innerHTML = viewWhatif(S, st, W);
  $('#tab-data').innerHTML = viewData(S);
  document.querySelectorAll('main>section').forEach(s => s.classList.toggle('on', s.id === 'tab-' + tab));
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const nav = $('#tabs'), ab = $('#tabs button.on');   // điện thoại: menu cuộn ngang → giữ tab đang chọn trong tầm nhìn
  if (nav && ab && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = ab.offsetLeft - (nav.clientWidth - ab.offsetWidth) / 2;
  const modalOpen = M.open || W.shareOpen || AG.open || LG.open;
  $('#modal').innerHTML = viewModal(S, M) + viewShareModal(S, st, W) + viewAgainDialog(S, AG) + viewLangDialog(S, LG);
  document.body.classList.toggle('noscroll', modalOpen);
  document.querySelectorAll('header.top, main').forEach(x => { x.inert = modalOpen; });   // chặn thao tác phía sau khi cửa sổ mở
}
const go = t => { tab = t; location.hash = t; render(); };
function refreshWhatifResults() {
  const node = $('#wfLiveResults');
  if (node) node.innerHTML = viewWhatifResults(S, computeStats(S), W);
  document.querySelectorAll('#wfTargets [data-target]').forEach(b => b.classList.toggle('on', +b.dataset.target === +W.target));
}

// ---- Thêm / gỡ học phần ----
const showModal = () => { render(); const m = $('#modal .modal'); if (m) m.focus(); };
const openModal = sem => { M.open = true; M.sem = sem; M.group = ''; M.sub = ''; M.q = ''; showModal(); };
const closeModal = () => {
  const sem = M.sem; M.open = false; M.group = ''; M.sub = ''; M.q = ''; render();
  const b = document.querySelector(`[data-add-sem="${sem}"]`); if (b) b.focus();
};
const pickCourse = id => {
  const c = CATALOG[id];
  if (!c || !GROUPS[M.group] || !modalIds(M).includes(id) || listCourses(S).some(x => x.id === id)) return;
  const seq = Seq.block(S, id, M.sem); if (seq) return toast(seq, false, 5000);
  const sem = M.sem, now = Plan.overMax(S, { ...c, block: GROUPS[M.group].block }, sem);
  if (now >= 0) return toast(overMsg(c, sem, now), false, 6000);
  S.added.push({ id, sem, group: M.group }); persist(); closeModal();
  toast(`Đã thêm ${c.id} vào ${semName(sem)}`);
};
// Chọn học lại / cải thiện một môn ở học kỳ sem: lưu điểm lần trước vào lịch sử, chuyển môn sang học kỳ sem
const studyAgain = (id, sem) => {
  const r = rec(id), course = listCourses(S).find(c => c.id === id);
  if (!course || course.sem >= sem || !Again.kind(r)) return;
  const now = Plan.overMax(S, course, sem);
  if (now >= 0) return toast(overMsg(course, sem, now), false, 6000);
  const kind = Grade.hasScore(r) && Grade.passed(r) ? 'improve' : 'retake';
  M.open = false; M.group = ''; M.sub = ''; M.q = '';
  undoable(`Đã xếp ${id} ${ATTEMPT[kind]} ở ${semShort(sem)}`, () => {
    if (Grade.hasCurrent(r)) { r.history = [...(r.history || []), { score: r.score, sem: course.sem, kind }]; r.score = null; }
    r.status = kind; placeCourse(id, sem);
  });
};
// Hủy lần học lại / cải thiện hiện tại: khôi phục điểm và học kỳ của lần học trước, bỏ lịch học của lần này
const removeAttempt = id => {
  const r = rec(id), course = listCourses(S).find(c => c.id === id);
  if (!course || !r.history || !r.history.length) return;
  const h = r.history[r.history.length - 1];
  undoable(`Đã gỡ ${course.name} khỏi ${semShort(course.sem)}, trở về ${semShort(h.sem)} (điểm ${Grade.round1(h.score).toFixed(1)})`, () => {
    r.history.pop(); if (!r.history.length) delete r.history;
    r.score = h.score; r.status = 'done'; placeCourse(id, h.sem);
    S.schedule = S.schedule.filter(e => e.course !== id);
  });
};
const removeAdded = id => {
  const n = Seq.next(id), ticked = Object.keys(EXTRA_COURSE).some(k => EXTRA_COURSE[k] === id && S.extras[k] === true);
  if (n && !ticked && S.added.some(a => a.id === n)) return toast(`Gỡ ${Seq.name(n)} trước rồi mới gỡ được ${Seq.name(id)}`, false, 5000);
  undoable(`Đã gỡ ${id}`, () => {
  S.added = S.added.filter(a => a.id !== id); S.planExcluded = S.planExcluded.filter(x => x !== id); delete S.courses[id];
  S.schedule = S.schedule.filter(e => e.course !== id);
  });
};
function setPlanMembership(id, include, sem) {
  const course = listCourses(S).find(c => c.id === id);
  if (!course) return;
  if (!Array.isArray(S.planExcluded)) S.planExcluded = [];
  if (include) {
    const next = +sem;
    if (!validSem(next) || Math.floor(next) > semCount(S) || semTooEarly(id, next) || tooHeavy(course, next)) return;
    S.planExcluded = S.planExcluded.filter(x => x !== id);
    if (course.added) { const item = S.added.find(a => a.id === id); if (item) item.sem = next; }
    else {
      const original = COURSES.find(c => c.id === id);
      if (original && original.sem === next) delete S.planSem[id]; else S.planSem[id] = next;
    }
    toast(`${id} đã thêm lại vào kế hoạch ${semShort(next)}`);
  } else {
    if (!S.planExcluded.includes(id)) S.planExcluded.push(id);
    toast(`${id} đã bỏ khỏi kế hoạch`);
  }
  persist(); render();
}
function moveCourse(id, sem) {
  const course = listCourses(S).find(c => c.id === id), next = +sem;
  if (!course || !validSem(next) || Math.floor(next) > semCount(S) || semTooEarly(id, next)) return;
  if (next !== course.sem && (seqStop(Seq.order(S, id, next) || Seq.blockNext(S, id, next)) || tooHeavy(course, next))) return;
  if (course.added) {
    const item = S.added.find(a => a.id === id);
    if (item) item.sem = next;
  } else {
    const original = COURSES.find(c => c.id === id);
    if (original && original.sem === next) delete S.planSem[id];
    else S.planSem[id] = next;
  }
  persist(); render(); toast(`${course.id} đã chuyển sang ${semShort(next)}`);
}
// Dựng lại giao diện nhưng giữ con trỏ ở ô nhập điểm (kể cả khi vừa bấm Tab sang ô kế tiếp)
function renderKeepFocus() {
  setTimeout(() => {
    const a = document.activeElement, d = a && a.dataset, key = d && (d.sc !== undefined ? ['sc', d.sc] : d.as !== undefined ? ['as', d.as] : d.tg !== undefined ? ['tg', d.tg] : d.stbtn !== undefined ? ['stbtn', d.stbtn] : null);
    render();
    if (!key) return;
    const n = document.querySelector(`[data-${key[0]}="${key[1]}"]`);
    if (n) { n.focus({ preventScroll: true }); if (n.select) n.select(); }
  }, 0);
}
const rec = id => (S.courses[id] = S.courses[id] || { status: '', score: null });
const theme = () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; persist(); render(); };
const doExport = () => { persist(); Store.export(S); toast('Đã xuất file student_k2026.json'); };
const doReset = () => { if (confirm('Xóa toàn bộ dữ liệu đã nhập và kế hoạch đã lưu?')) undoable('Đã đặt lại dữ liệu', () => { S = Store.fresh(); Object.assign(W, { target: 7, assumed: {}, sem: '', scope: 'graduation', selectedScenario: '', scenarioName: '', shareOpen: false, semTouched: false }); }); };

function downloadSummaryCard() {
  const st = computeStats(S), all = studyCourses(S), pr = WHATIF.predict(st, W.assumed, all, S.courses, W.sem);
  const need = WHATIF.need(st, W.target, { scope: W.scope, semester: W.sem, assumed: W.assumed, list: all, courses: S.courses });
  const title = W.scenarioName || 'Kịch bản hiện tại';
  const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return toast('Không thể tạo ảnh trên trình duyệt này');
  const bg = ctx.createLinearGradient(0, 0, 1200, 630); bg.addColorStop(0, '#102b4c'); bg.addColorStop(1, '#2563eb');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.beginPath(); ctx.arc(1080, 70, 210, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#bfdbfe'; ctx.font = '700 24px Segoe UI, sans-serif'; ctx.fillText('K2026 · TRÍ TUỆ NHÂN TẠO', 76, 78);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 48px Segoe UI, sans-serif'; ctx.fillText(title.slice(0, 32), 76, 154);
  ctx.fillStyle = '#dbeafe'; ctx.font = '500 24px Segoe UI, sans-serif'; ctx.fillText(W.sem ? `Mô phỏng học kỳ ${W.sem}` : 'Mô phỏng nhiều học kỳ', 76, 202);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 112px Segoe UI, sans-serif'; ctx.fillText(pr.avg.toFixed(2), 76, 350);
  ctx.fillStyle = '#bfdbfe'; ctx.font = '600 24px Segoe UI, sans-serif'; ctx.fillText('ĐTBTL HỆ 10 DỰ BÁO', 82, 395);
  ctx.fillStyle = '#ffffff'; ctx.font = '600 30px Segoe UI, sans-serif'; ctx.fillText(`Xếp loại: ${pr.rank}`, 76, 470);
  ctx.fillStyle = '#dbeafe'; ctx.font = '500 24px Segoe UI, sans-serif';
  const needLine = need.status === 'select-term' ? 'Chọn học kỳ để tính điểm mục tiêu' : need.ok ? `Mục tiêu ${W.target.toFixed(1)} · cần đạt ${need.x.toFixed(2)} điểm trung bình` : `Mục tiêu ${W.target.toFixed(1)} · hiện không khả thi`;
  ctx.fillText(needLine, 76, 522);
  ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = '500 18px Segoe UI, sans-serif'; ctx.fillText('Tạo từ ứng dụng Quản lý Tiến độ Học tập K2026', 76, 584);
  canvas.toBlob(blob => {
    if (!blob) return toast('Không thể xuất ảnh PNG');
    const a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = `k2026-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mo-phong'}.png`;
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Đã tải thẻ tóm tắt PNG');
  }, 'image/png');
}
function openShareCard() {
  W.shareOpen = true; render();
  const modal = $('#modal .wf-share-modal'); if (modal) modal.focus();
}
function closeShareCard() {
  W.shareOpen = false; render();
  const button = $('#wfShare'); if (button) button.focus({ preventScroll: true });
}

// Nút "⋯" (chỉ hiện trên điện thoại): mở/đóng các thao tác Giao diện / Đặt lại
const setMore = open => { const h = $('header.top'), b = $('#btnMore'); h.classList.toggle('menu-open', open); if (b) b.setAttribute('aria-expanded', open); };
document.addEventListener('click', e => {
  const t = e.target;
  // Liên kết tài liệu ngoài khi đang ngoại tuyến: báo trước thay vì mở trang lỗi của trình duyệt
  const ext = t.closest && t.closest('a[target="_blank"]');
  if (ext && isOffline()) { e.preventDefault(); return toast('Đang ngoại tuyến: tài liệu này cần kết nối mạng để mở', false, 4000); }
  if (t.id === 'toastUndo') return doUndo();
  if (t.closest('#btnMore')) return setMore(!$('header.top').classList.contains('menu-open'));
  if (!t.closest('#actions') || t.closest('button,label')) setMore(false);
  const sb = t.closest('[data-stbtn]'), so = t.closest('[data-stopt]');
  if (so && stBtn) return setStatus(stBtn.dataset.stbtn, so.dataset.stopt);
  if (sb) { const same = sb === stBtn; closeStMenu(); if (!same) openStMenu(sb); return; }
  closeStMenu();
  if (LG.open) {
    if (t.closest('[data-lang-ok]')) return saveLang();
    if (t.closest('[data-lang-clear]')) return clearLang();
    if (t.closest('[data-lang-cancel]') || t.classList.contains('lang-bg')) return closeLang();
    return;
  }
  if (t.closest('[data-lang-open]')) return openLang();
  if (AG.open) { if (t.closest('[data-ag-ok]')) return confirmAgainDialog(); if (t.closest('[data-ag-cancel]') || t.classList.contains('ag-bg')) return closeAgainDialog(); return; }
  if (W.shareOpen && t.classList.contains('wf-modal-bg')) return closeShareCard();
  if (M.open && t.classList.contains('mbg')) return closeModal();           // bấm vùng tối ngoài cửa sổ
  const m = t.closest('[data-add-sem],[data-grp],[data-sub],[data-back],[data-close],[data-pick],[data-again],[data-rm-again],[data-rm],[data-plan-remove],[data-plan-include],[data-share-close]');
  if (m) {                                                                   // closest(): nút/dòng có phần tử con bên trong
    const k = m.dataset;
    if (k.addSem) openModal(+k.addSem);
    else if (k.grp) { M.group = k.grp; M.sub = ''; M.q = ''; showModal(); }
    else if (k.sub) { M.sub = k.sub; M.q = ''; showModal(); }
    else if (k.back !== undefined) { if (M.sub) M.sub = ''; else M.group = ''; M.q = ''; showModal(); }   // lùi 1 bước
    else if (k.close !== undefined) closeModal();
    else if (k.pick) pickCourse(k.pick);
    else if (k.again) studyAgain(k.again, M.sem);
    else if (k.rmAgain) removeAttempt(k.rmAgain);
    else if (k.rm) removeAdded(k.rm);
    else if (k.planRemove) setPlanMembership(k.planRemove, false);
    else if (k.planInclude) { const select = document.querySelector(`[data-restore-sem="${k.planInclude}"]`); setPlanMembership(k.planInclude, true, select && select.value); }
    else if (k.shareClose !== undefined) closeShareCard();
    return;
  }
  const d = t.dataset;
  const bg = t.closest('[data-block-go]');
  if (bg) { F.block = bg.dataset.blockGo; F.sem = ''; F.q = ''; return go('courses'); }   // "Xem môn" → tab Học phần lọc theo khối
  const gb = t.closest('[data-go]');
  if (gb && !d.tab) return go(gb.dataset.go);
  if (d.tab) go(d.tab);
  else if (t.closest('[data-target]')) { W.target = +t.closest('[data-target]').dataset.target; const x = $('#wgTarget'); if (x) x.value = W.target; refreshWhatifResults(); }
  else if (d.del !== undefined) undoable('Đã xóa buổi học', () => S.schedule.splice(+d.del, 1));
  else if (t.id === 'btnTheme' || t.id === 'btnTheme2') theme();
  else if (t.id === 'btnExport2') doExport();
  else if (t.id === 'btnReset' || t.id === 'btnReset2') doReset();
  else if (t.id === 'btnBackup') {   // tải bản gốc được giữ lại khi dữ liệu hỏng / phải chuẩn hóa lúc mở
    const b = Store.backup(); if (!b) return toast('Không có bản gốc được giữ lại');
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([b.raw], { type: 'application/json' }));
    a.href = url; a.download = 'k2026-ban-goc.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  else if (t.id === 'wReset') { W.assumed = {}; render(); }
  else if (t.id === 'wfShare') openShareCard();
  else if (t.id === 'wfDownloadCard') downloadSummaryCard();
  else if (t.id === 'wfSaveScenario' || t.id === 'wfUpdateScenario') {
    const saved = Store.saveScenario(S, { id: t.id === 'wfUpdateScenario' ? W.selectedScenario : '', name: $('#wfScenarioName').value, target: W.target, scope: W.scope, sem: W.sem, assumed: W.assumed });
    W.selectedScenario = saved.id; W.scenarioName = saved.name; persist(); render(); toast('Đã lưu kịch bản mô phỏng');
  }
  else if (t.id === 'wfDeleteScenario' && W.selectedScenario) {
    const item = S.scenarios.find(x => x.id === W.selectedScenario);
    if (item) undoable(`Đã xóa kịch bản “${item.name}”`, () => { Store.deleteScenario(S, W.selectedScenario); W.selectedScenario = ''; W.scenarioName = ''; });
  }
  else if (t.id === 'sc-add') {
    const e = { course: $('#sc-course').value, day: +$('#sc-day').value, campus: Object.keys(CAMPUS)[0], type: $('#sc-type').value,
      start: Number($('#sc-start').value), len: Number($('#sc-len').value) };
    if (!e.course) return;
    const err = $('#sc-start').value === '' || $('#sc-len').value === '' ? 'Nhập đủ tiết bắt đầu và số tiết.' : Sched.check(e.start, e.len, e.campus);
    if (err) { $('#sc-err').textContent = err; return; }
    const cl = Sched.clashes(S.schedule, e), nm = id => (listCourses(S).find(c => c.id === id) || {}).name || id;
    if (cl.length && !confirm(`Trùng giờ với: ${cl.map(x => `${nm(x.course)} (tiết ${x.start}–${x.start + x.len - 1})`).join(', ')}.\nVẫn thêm lịch này?`)) return;
    S.schedule.push(e); persist(); render(); toast(cl.length ? 'Đã thêm — lưu ý: lịch bị trùng giờ' : 'Đã thêm lịch học');
  }
  else if (d.addTerm !== undefined) { if (semCount(S) < MAX_SEM) { S.semCount = semCount(S) + 1; persist(); render(); toast(`Đã thêm Học kỳ ${S.semCount}`); } }
  else if (d.rmTerm !== undefined) {
    const n = semCount(S), used = semUsed(S, n) || (n % 2 === 0 && semUsed(S, n + 0.5));   // kèm học kỳ hè ngay sau HK n
    if (n <= MIN_SEM) return;
    if (used) return toast(`Học kỳ ${n}${n % 2 === 0 ? ' (hoặc học kỳ hè sau nó)' : ''} còn học phần hoặc điểm lần học trước, không xóa được`);
    undoable(`Đã xóa Học kỳ ${n}`, () => { S.semCount = n - 1; if (Math.floor(+F.sem) === n) F.sem = ''; if (Math.floor(+W.sem) === n) W.sem = ''; });
  }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  // Hộp ngoại ngữ: đổi loại chứng chỉ → xóa các ô cũ, vẽ lại ô nhập của chứng chỉ mới
  if (t.id === 'lgCert') { LG.d = { cert: t.value }; render(); const f = $('[data-lang-f]') || $('#lgCert'); if (f) f.focus(); return; }
  if (d.langD !== undefined) return setLangDate(t, true);
  if (d.langF !== undefined) { LG.d[d.langF] = t.value; return refreshLangResult(); }
  // Rời ô nhập: hiện lại đúng giá trị đã dùng để tính (điểm thử 0–10, mục tiêu 5–10)
  if (d.as !== undefined) { const v = W.assumed[d.as]; t.value = v === '' || v === undefined ? '' : v; return; }
  if (t.id === 'wgTarget') { t.value = W.target; return; }
  // Điểm / điểm mục tiêu: chỉ nhận số 0–10 (như khi nhập file). Giá trị sai (15, -3, chữ) bị TỪ CHỐI, giữ giá trị cũ, không tự kẹp.
  const badScore = () => (t.validity && t.validity.badInput) || (t.value !== '' && !Grade.valid(t.value));
  if ((d.sc !== undefined || d.tg !== undefined) && badScore()) {
    const r = rec(d.sc !== undefined ? d.sc : d.tg);
    t.value = d.sc !== undefined ? (Grade.hasCurrent(r) ? r.score : '') : (IMPROVE.hasTarget(r) ? r.target : '');
    return toast('Điểm phải là số từ 0 đến 10 — giá trị vừa nhập không được lưu', false, 4000);
  }
  if (d.sc !== undefined && t.value !== '') {
    const c = listCourses(S).find(x => x.id === d.sc), seq = c && Seq.block(S, c.id, c.sem);
    if (seq) { const r = rec(d.sc); t.value = Grade.hasCurrent(r) ? r.score : ''; return toast(seq, false, 5000); }
  }
  if (d.sc !== undefined) { const r = rec(d.sc), v = t.value === '' ? null : +t.value; r.score = v; if (v !== null && !ATTEMPT[r.status]) r.status = 'done';
    // Anh văn / Thể dục: xóa điểm → về "Chưa học", không để "Đã xong" không điểm (sẽ bị hiểu là được miễn)
    if (v === null && r.status === 'done' && !(r.history || []).length && (SEQ[d.sc] || Seq.next(d.sc))) r.status = '';
    persist(); renderKeepFocus(); }
  else if (d.extra) {
    if (d.extra === 'gdtc2' && t.checked && !Seq.studied(S, EXTRA_COURSE.gdtc1)) return seqStop('Chưa học Thể dục 1 nên chưa đánh dấu được Thể dục 2');
    if (d.extra === 'gdtc1' && !t.checked && S.extras.gdtc2 === true) return seqStop('Bỏ đánh dấu Thể dục 2 trước rồi mới bỏ được Thể dục 1');
    S.extras[d.extra] = t.checked; persist(); render();
  }
  else if (d.planSem !== undefined) moveCourse(d.planSem, t.value);
  else if (d.tg !== undefined) { const r = rec(d.tg); r.target = t.value === '' ? null : Math.round(+t.value * 10) / 10; persist(); renderKeepFocus(); }
  else if (t.id === 'wSem') { W.semTouched = true; W.sem = t.value; render(); }
  else if (t.id === 'wgScope') { W.semTouched = true; W.scope = t.value; refreshWhatifResults(); }
  else if (t.id === 'wfScenario') {
    const scenario = S.scenarios.find(x => x.id === t.value);
    if (!scenario) Object.assign(W, { target: 7, assumed: {}, selectedScenario: '', scenarioName: '', semTouched: false });
    else Object.assign(W, { semTouched: true, target: scenario.target, assumed: { ...scenario.assumed }, scope: scenario.scope, sem: scenario.sem, selectedScenario: scenario.id, scenarioName: scenario.name });
    render();
  }
  else if (t.id === 'fsem') { F.sem = t.value; render(); } else if (t.id === 'fblock') { F.block = t.value; render(); }
  else if (t.id === 'fileImport') {
    const f = t.files[0]; if (!f) return; const rd = new FileReader();
    rd.onload = () => {
      let next;   // kiểm tra + chuẩn hóa trên bản tạm; chỉ thay dữ liệu hiện tại khi thành công
      try { const d = JSON.parse(rd.result); if (!Store.validate(d)) throw 0; next = Store.fix({ ...Store.fresh(), ...d }); }
      catch (x) { return toast('File không hợp lệ: cần file .json xuất từ ứng dụng K2026 (courses phải là đối tượng theo mã học phần)', false, 5000); }
      const notes = Store.notes.slice();
      // Ghi file nhập vào bộ nhớ trước; chỉ thay dữ liệu đang hiển thị và báo thành công khi ghi được
      if (!Store.save(next)) return toast('Không lưu được dữ liệu nhập (bộ nhớ trình duyệt đầy hoặc bị chặn). Dữ liệu hiện tại được giữ nguyên.', false, 8000);
      S = next; saveFailed = false; render();
      toast(notes.length ? `Đã nhập dữ liệu. Lưu ý: ${notes.join('; ')}.` : 'Đã nhập dữ liệu', false, notes.length ? 9000 : 1800);
    };
    rd.onerror = rd.onabort = () => toast('Không đọc được tệp (tệp lỗi hoặc bị hủy). Dữ liệu hiện tại được giữ nguyên — hãy chọn lại tệp.', false, 6000);
    rd.readAsText(f); t.value = '';
  }
});
document.addEventListener('keydown', e => {
  if (stBtn) {
    const o = [...document.querySelectorAll('#stmenu .stopt')], i = o.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); return closeStMenu(true); }
    if (e.key === 'ArrowDown') { e.preventDefault(); return o[(i + 1) % o.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); return o[(i - 1 + o.length) % o.length].focus(); }
    if (e.key === 'Tab') return closeStMenu();
  }
  if (LG.open) {
    if (e.key === 'Escape') { e.preventDefault(); return closeLang(); }
    const ds = e.target.dataset || {};
    if (e.key === 'Enter' && (ds.langF !== undefined || ds.langD !== undefined)) { e.preventDefault(); if (ds.langD !== undefined) setLangDate(e.target, true); return saveLang(); }
    if (ds.langD !== undefined) {   // gõ / - . → sang ô sau; xóa khi ô trống → về ô trước
      if (['/', '-', '.'].includes(e.key)) { e.preventDefault(); if (e.target.value) focusPart(langDates()[+ds.langD + 1]); }
      else if (e.key === 'Backspace' && !e.target.value && +ds.langD) { e.preventDefault(); langDates()[+ds.langD - 1].focus(); }
    }
    return;
  }
  if (AG.open) {
    if (e.key === 'Escape') { e.preventDefault(); return closeAgainDialog(); }
    if (e.key === 'Enter' && e.target.id === 'agSem') { e.preventDefault(); return confirmAgainDialog(); }
    return;
  }
  if (M.open || W.shareOpen) {
    if (e.key === 'Escape') { e.preventDefault(); if (W.shareOpen) closeShareCard(); else closeModal(); return; }
    if (M.open && e.key === 'Enter' && e.target.dataset && e.target.dataset.pick) pickCourse(e.target.dataset.pick);
  }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.langD !== undefined) return setLangDate(t, false, /^delete/.test(e.inputType || ''));
  if (d.langF !== undefined) { LG.d[d.langF] = t.value; return refreshLangResult(); }   // Đạt / Chưa đạt cập nhật ngay khi gõ
  if (d.as !== undefined || d.asRange !== undefined) {
    const id = d.as !== undefined ? d.as : d.asRange;
    const value = t.value === '' ? '' : Number.isFinite(+t.value) ? Math.min(10, Math.max(0, +t.value)) : '';
    W.assumed[id] = value;
    const number = document.querySelector(`[data-as="${id}"]`), range = document.querySelector(`[data-as-range="${id}"]`), preview = document.querySelector(`[data-grade-preview="${id}"]`);
    if (number && number !== t) number.value = value === '' ? '' : value;
    if (range && range !== t) range.value = value === '' ? 0 : value;
    if (preview) preview.innerHTML = value === '' ? '—' : gradeChip({ score: value });
    refreshWhatifResults(); return;
  }
  if (t.id === 'wgTarget') {
    W.target = t.value === '' || !Number.isFinite(+t.value) ? 5 : Math.min(10, Math.max(5, +t.value));
    refreshWhatifResults(); return;
  }
  if (t.id === 'wfScenarioName') { W.scenarioName = t.value; return; }
  if (e.target.id === 'mq') { M.q = e.target.value; $('#mlist').innerHTML = modalTable(S, M); return; }   // chỉ cập nhật bảng, giữ nguyên ô nhập (an toàn với gõ Telex/VNI)
  if (e.target.id === 'fq') {   // chỉ cập nhật bảng, giữ nguyên ô nhập (an toàn với gõ Telex/VNI)
    F.q = e.target.value; closeStMenu();
    const tmp = document.createElement('div'); tmp.innerHTML = viewCourses(S, F);
    $('#ctable').innerHTML = tmp.querySelector('#ctable').innerHTML;
  } });
window.addEventListener('scroll', () => closeStMenu(), true);
window.addEventListener('resize', () => closeStMenu());
// Rời / ẩn trang: chỉ chốt ô đang nhập dở (vd. gõ điểm chưa bấm ra ngoài); KHÔNG ghi lại toàn bộ dữ liệu cũ của tab
// → tab cũ đóng sau không ghi đè thay đổi của tab khác, dữ liệu lưu bị hỏng không bị ghi đè bằng dữ liệu trống.
const commitActive = () => { const a = document.activeElement; if (a && a.matches && a.matches('input[data-sc], input[data-tg]')) a.dispatchEvent(new Event('change', { bubbles: true })); };
window.addEventListener('beforeunload', commitActive);
document.addEventListener('visibilitychange', () => { if (document.hidden) commitActive(); });
// Tab khác vừa lưu → nạp lại dữ liệu mới nhất để các tab luôn đồng bộ
window.addEventListener('storage', e => {
  if (e.key !== KEY || e.newValue === null) return;
  try { const d = JSON.parse(e.newValue); if (!Store.validate(d)) return; S = Store.fix(d); render(); toast('Đã cập nhật dữ liệu mới từ tab khác'); } catch (x) {}
});
window.addEventListener('hashchange', () => { tab = tabFromHash(); render(); });
// Chỉ báo ngoại tuyến: ứng dụng vẫn chạy bằng dữ liệu lưu trên máy; chỉ các liên kết tài liệu ngoài cần mạng
const netBadge = () => {
  let b = $('#netBadge');
  if (!b) { b = Object.assign(document.createElement('span'), { id: 'netBadge', textContent: 'Đang ngoại tuyến', title: 'Không có kết nối mạng. Ứng dụng vẫn chạy và lưu dữ liệu trên máy; chỉ liên kết tài liệu ngoài cần mạng.' }); b.setAttribute('role', 'status'); const brand = $('header.top .brand > div') || $('header.top .brand'); if (brand) brand.appendChild(b); }
  b.hidden = !isOffline();
};
window.addEventListener('online', () => { netBadge(); toast('Đã có kết nối mạng'); });
window.addEventListener('offline', () => { netBadge(); toast('Mất kết nối mạng — ứng dụng vẫn dùng được, dữ liệu lưu trên máy', false, 4000); });
render();
netBadge();
// Thông báo khi mở: dữ liệu lưu bị hỏng, hoặc đã được chuẩn hóa (bản gốc giữ ở tab Dữ liệu & Cấu hình)
if (startIssue) toast(startIssue, false, 12000);
else if (startNotes.length) toast(`Dữ liệu đã lưu được chuẩn hóa khi mở: ${startNotes.join('; ')}. Bản gốc được giữ ở tab Dữ liệu & Cấu hình.`, false, 12000);
