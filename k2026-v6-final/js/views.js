// Giao diện từng tab (tách theo CN). Mỗi hàm trả về chuỗi HTML.
const pct = (a, b) => Math.min(100, Math.round(a / b * 1000) / 10);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Nút Gỡ cho lần học lại / cải thiện (môn đã có lần học trước): chỉ hủy lần học này, trả môn về học kỳ và điểm cũ
const rmAgainBtn = (S, c) => { const h = ((S.courses[c.id] || {}).history || []).slice(-1)[0]; return h ? `<button class="pill rm" data-rm-again="${c.id}" title="Không học lại / cải thiện ở ${semShort(c.sem)} nữa: trở về ${semShort(h.sem)}, điểm ${Grade.round1(h.score).toFixed(1)}">Gỡ</button>` : ''; };
const typeChip = t => `<span class="ty ty-${t}">${t}</span>`;
// Học lại: điểm dưới 5.0 bắt buộc học lại. Học cải thiện: điểm ≥ 5.0 nhưng thấp hơn điểm mục tiêu.
// Cả hai: điểm lần trước được giữ trong lịch sử, điểm tính ĐTBTL = điểm lần học cuối (SCORE_RULE trong grading.js).
const STATUSES = [['', 'Chưa học', 'none'], ['doing', 'Đang học', 'doing'], ['done', 'Đã xong', 'done'], ['retake', 'Học lại', 'retake'], ['improve', 'Học cải thiện', 'improve']];
const semOpts = (S, cur) => termList(S).map(i => `<option value="${i}" ${+cur === i ? 'selected' : ''}>${isSummer(i) ? `Hè năm ${summerYear(i)}` : i}</option>`).join('');   // gồm cả học kỳ hè để chuyển môn vào hè
// Thanh học kỳ hè (chưa có môn): bấm để mở cửa sổ chọn môn, không bấm thì không ảnh hưởng gì
const summerBtn = sem => `<button class="summer-btn" data-add-sem="${sem}"><span class="sun" aria-hidden="true">☀</span><b>${semName(sem)}</b><span class="mut">Không bắt buộc · tối đa ${PLAN_LIMITS.summer} TC · bấm để chọn môn học hè</span><span class="summer-plus" aria-hidden="true">+</span></button>`;
const ICON_SEARCH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const gradeChip = r => { const s = Grade.best(r); if (s === null) return '—'; const b = Grade.band(s); return `<span class="g g${b.cls}">${b.l}</span>`; };

// Cửa sổ "Thêm học phần": bước 1 chọn nhóm (theo học kỳ) → [bước 2 chọn lựa chọn con nếu nhóm có] → bước cuối chọn học phần
function modalTable(S, M) {
  const have = {};
  listCourses(S).forEach(c => { have[c.id] = c.sem; });
  const all = modalIds(M).map(id => CATALOG[id]), dt = all.some(c => c.dt), cols = dt ? 8 : 7;   // cột ĐT (đề tài) chỉ hiện ở mục 7.2.3
  const load = Plan.load(S, M.sem);   // khối lượng hiện có của học kỳ đang thêm
  const rows = all.filter(c => matchQ(c, M.q)).map(c => {
    const at = have[c.id], over = !at && load + c.tc > semMax(M.sem), seq = at ? '' : Seq.block(S, c.id, M.sem), off = at || over || seq;
    return `<tr class="${off ? 'dis' : 'pick'}" ${off ? '' : `data-pick="${c.id}" tabindex="0"`}><td>${c.id}</td><td>${esc(c.name)}${at ? ` <span class="badge wn">Đã có ở ${semShort(at)}</span>` : seq ? `<br><span class="badge no">${esc(seq)}</span>` : over ? ` <span class="badge no" title="${semName(M.sem)} đã có ${load} TC">Vượt ${semMax(M.sem)} TC</span>` : ''}</td><td>${c.tc}</td><td>${typeChip(c.type)}</td><td>${c.lt}</td><td>${c.th}</td><td>${c.bt}</td>${dt ? `<td>${c.dt || ''}</td>` : ''}</tr>`;
  }).join('');
  return `<table><tr><th>Mã HP</th><th>Tên học phần</th><th>TC</th><th>Loại</th><th title="Số tiết lý thuyết">LT</th><th title="Số tiết thực hành">TH</th><th title="Số tiết bài tập">BT</th>${dt ? '<th title="Số tiết thực hiện đề tài">ĐT</th>' : ''}</tr>${rows || `<tr><td colspan="${cols}">Không có học phần khớp.</td></tr>`}</table>`;
}
function viewModal(S, M) {
  if (!M.open) return '';
  const g = GROUPS[M.group], sub = g && g.subs ? g.subs.find(x => x.key === M.sub) : null;
  const step = !g ? 1 : (g.subs && !sub ? 2 : 3);
  const where = g ? `${esc(g.name)}${sub ? ' › ' + esc(sub.name) : ''}` : '';
  const hint = step === 1 ? 'Chọn nhóm kiến thức' : step === 2 ? `${where} · chọn một ${g.unit}` : `${where} · bấm vào một học phần để thêm`;
  const head = `<div class="mh"><div><h3 id="mtitle">Thêm học phần vào ${semName(M.sem)}</h3><span class="mut">${isSummer(M.sem) && step === 1 ? 'Học kỳ hè không bắt buộc · ' : ''}${hint}</span></div><button class="pill" data-close="1" aria-label="Đóng">✕</button></div>`;
  const card = (attr, title, line) => `<button class="gcard" ${attr}><b>${title}</b><span class="mut">${line}</span></button>`;
  let body;
  if (step === 1) {
    // Môn học lại / cải thiện từ các học kỳ trước (gồm cả môn Toán, cơ sở ngành… cố định trong CTĐT)
    const again = Again.list(S, M.sem).map(c => { const r = S.courses[c.id], k = Again.kind(r), b = Grade.best(r);
      return `<button class="again-row" data-again="${c.id}"><span><b>${esc(c.name)}</b><span class="mut">${c.id} · ${c.tc} TC · đang ở ${semShort(c.sem)}${b !== null ? ` · điểm ${b.toFixed(1)}` : ''}</span></span><span class="badge ${k === 'retake' ? 'no' : 'wn'}">${k === 'retake' ? 'Học lại' : 'Học cải thiện'}</span></button>`; }).join('');
    body = `<div class="mb">${again ? `<h4 class="again-h">Học lại / Học cải thiện ở ${semShort(M.sem)}</h4><div class="again-list">${again}</div><h4 class="again-h">Thêm học phần mới</h4>` : ''}<div class="gcards">${groupsFor(M.sem).map(([k, x]) => card(`data-grp="${k}"`, esc(x.name), `${x.subs ? `${x.subs.length} ${x.unit}` : `${x.ids.length} học phần`}${M.sem < x.from ? ` · khuyến nghị từ HK${x.from}` : ''}`)).join('')}</div></div>`;
  } else if (step === 2) {
    body = `<div class="mt"><button class="pill" data-back="1">← Quay lại</button></div>
      <div class="mb"><div class="gcards">${g.subs.map(x => card(`data-sub="${x.key}"`, esc(x.name), `${esc(x.desc)} · ${x.ids.length} học phần`)).join('')}</div></div>`;
  } else {
    const dt = modalIds(M).some(id => CATALOG[id].dt);
    body = `<div class="mt"><button class="pill" data-back="1">← Quay lại</button><input id="mq" placeholder="Tìm theo mã hoặc tên…" value="${esc(M.q)}" autocomplete="off"></div>
      ${sub && sub.note ? `<div class="mnote">${esc(sub.note)}</div>` : ''}
      <div class="mb tbl" id="mlist">${modalTable(S, M)}</div><div class="mf mut">LT = tiết lý thuyết · TH = tiết thực hành · BT = tiết bài tập${dt ? ' · ĐT = tiết thực hiện đề tài' : ''} · BB = Bắt buộc, TC = Tự chọn</div>`;
  }
  return `<div class="mbg"><div class="modal${sub && sub.wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mtitle" tabindex="-1">${head}${body}</div></div>`;
}

// Ô Ngoại ngữ ở Dashboard: bấm để mở hộp chọn chứng chỉ (không tick tay như các ô khác)
const langChip = (S, ok) => {
  const l = S.lang, info = l ? Lang.short(l) : '';
  const left = Lang.daysLeft(l), exp = left === null ? '' : ` · ${Lang.expText(l)}`, soon = ok && left !== null && left <= Lang.SOON;
  const state = ok ? (info ? `${esc(info)} · Đạt` : 'Đạt (đánh dấu tay)') : (info ? `${esc(info)} · ${l.date ? 'Chưa đạt' : 'Thiếu ngày cấp'}` : 'Chưa có chứng chỉ');
  return `<button type="button" class="dchip dchip-btn ${soon ? 'soon' : ok ? 'on' : l ? 'fail' : ''}" data-lang-open title="Bấm để nhập chứng chỉ ngoại ngữ">${ok ? '✓' : '○'} Ngoại ngữ · ${state}${exp}</button>`;
};
// Hộp nhập chứng chỉ chuẩn ngoại ngữ đầu ra (hiện giữa màn hình)
function viewLangDialog(S, LG) {
  if (!LG.open) return '';
  const c = LANG_CERTS[LG.d.cert], r = Lang.check(LG.d);
  const has = k => LG.d[k] !== '' && LG.d[k] !== undefined && LG.d[k] !== null;
  const field = f => f.opts
    ? `<label class="ag-field"><span>${f.label} <span class="mut">(cần ${esc(Lang.needText(f))})</span></span><select data-lang-f="${f.k}"><option value="">— Chọn —</option>${f.opts.map(([v, t]) => `<option value="${v}" ${has(f.k) && +LG.d[f.k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`
    : `<label class="ag-field"><span>${f.label} <span class="mut">(${f.min}–${f.max}, cần ≥ ${f.need})</span></span><input type="number" data-lang-f="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" inputmode="decimal" value="${has(f.k) ? esc(LG.d[f.k]) : ''}" placeholder="${f.min}–${f.max}"></label>`;
  return `<div class="mbg ag-bg lang-bg"><div class="modal ag-modal lang-modal" role="dialog" aria-modal="true" aria-labelledby="lgTitle" tabindex="-1">
    <div class="mh"><div><h3 id="lgTitle">Chuẩn ngoại ngữ đầu ra</h3><span class="mut">${esc(LANG_LABEL)}</span></div><button class="pill" data-lang-cancel aria-label="Đóng">✕</button></div>
    <div class="mb">
      <label class="ag-field"><span>Chứng chỉ</span><select id="lgCert"><option value="">— Chọn chứng chỉ —</option>${Object.entries(LANG_CERTS).map(([k, x]) => `<option value="${k}" ${LG.d.cert === k ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      ${c ? `<p class="mut lang-by">${esc(c.by)}${c.total ? ` · tổng ≥ ${c.total}, mỗi phần đạt mức tối thiểu` : ''}${c.note ? ` · ${esc(c.note)}` : ''}</p>${c.fields.map(field).join('')}
      <div class="ag-field" role="group" aria-label="Ngày cấp chứng chỉ"><span>Ngày cấp chứng chỉ <span class="mut">(${c.years ? `bắt buộc · hạn ${c.years} năm, tự tính` : 'bắt buộc · chứng chỉ này không có hạn'})</span></span><div class="lang-date">${Lang.splitDate(LG.d.date).map((v, i) => { const [ph, n, name] = Lang.DATE_PARTS[i]; return `<input type="text" data-lang-d="${i}" inputmode="numeric" autocomplete="off" maxlength="${n}" placeholder="${ph}" aria-label="${name} cấp" value="${esc(v)}">`; }).join('<span aria-hidden="true">/</span>')}</div></div>` : ''}
      <div id="lgResult" class="lang-result ${r.done ? (r.ok ? 'ok' : 'no') : ''}" role="status">${langResult(r)}</div>
      <div class="row ag-btns">${S.lang || S.extras.ngoai ? '<button class="pill rm" data-lang-clear>Xóa chứng chỉ</button>' : ''}<button class="pill" data-lang-cancel>Hủy</button><button class="pill ag-ok" data-lang-ok>Lưu</button></div>
    </div></div></div>`;
}
const langResult = r => r.done ? `<b>${r.ok ? '✓ Đạt' : '✕ Chưa đạt'}</b><span>${esc(r.msg.replace(/^Chưa đạt — /, ''))}</span>` : `<span class="mut">${esc(r.msg)}</span>`;
const EXTRA_SHORT = { gdtc1: ['Thể dục 1', 'Đạt'], gdtc2: ['Thể dục 2', 'Đạt'], gdqp: ['GDQP-AN', 'Hoàn thành'], ngoai: ['Ngoại ngữ', 'Đạt'] };
function viewDash(S, st) {   // CN-03
  const ex = Object.fromEntries(EXTRAS.map(([k]) => [k, extraOk(S, k)])), left = TOTAL_TC - st.tc, keys = Object.keys(BLOCKS);   // tick tay hoặc đạt học phần Thể dục
  const missEx = EXTRAS.filter(([k]) => !ex[k]).map(([k]) => EXTRA_SHORT[k][0]);
  const exTc = EXTRAS.reduce((n, [k, , tc]) => n + (ex[k] ? tc : 0), 0);   // TC GDTC + GDQP-AN đã tick đạt
  const allTc = st.tc + exTc, goalTc = TOTAL_TC + EXTRA_TC, p = pct(allTc, goalTc);   // tiêu đề: 138 TC chuyên môn + 8 TC GDTC, GDQP-AN
  const avgOk = st.Nall > 0 && st.avgAll + EPS >= AVG_MIN;   // ĐTB gồm cả môn rớt
  const warn = [
    [st.tc >= TOTAL_TC, st.tc >= TOTAL_TC ? `Chuyên môn: đủ ${TOTAL_TC} TC` : `Chuyên môn: còn thiếu ${left} / ${TOTAL_TC} TC`],
    [avgOk, !st.Nall ? 'ĐTB: chưa có điểm' : `ĐTB (gồm môn rớt) ${st.avgAll.toFixed(2)} ${avgOk ? '≥' : '&lt;'} ${AVG_MIN.toFixed(1)}`],
    [!st.missingBB.length, !st.missingBB.length ? 'Học phần bắt buộc: đã đạt đủ'
      : `<span title="${esc(st.missingBB.map(c => c.id + ' ' + c.name).join('\n'))}">Học phần bắt buộc chưa đạt: ${st.missingBB.length} HP (${st.missingBB.slice(0, 5).map(c => esc(c.name)).join(', ')}${st.missingBB.length > 5 ? ', …' : ''})</span>`],
    [st.structure.ok, st.structure.ok ? 'Cơ cấu nhóm tự chọn và phương án tốt nghiệp: đủ'
      : `Cơ cấu nhóm còn thiếu: ${st.structure.missing.map(x => esc(x.text)).join('; ')}`],
    [!missEx.length, missEx.length ? `Điều kiện phụ: còn thiếu ${missEx.join(', ')}` : 'Điều kiện phụ: đã đủ'],
    [st.blocks.tn >= BLOCKS.tn.tc, `Khối tốt nghiệp: ${st.blocks.tn} / ${BLOCKS.tn.tc} TC`]
  ];
  if (st.failed.length) warn.push([false, `${st.failed.length} học phần chưa đạt (dưới 5,0) cần học lại: ${st.failed.map(c => esc(c.name)).join(', ')}`]);
  const allOk = warn.every(w => w[0]);
  // Thanh tổng: 4 đoạn theo tỉ lệ TC của từng khối, mỗi đoạn tô theo tiến độ khối đó
  const seg = keys.map(k => `<div class="dseg" style="flex:${BLOCKS[k].tc}" title="${BLOCKS[k].name}: ${st.blocks[k]} / ${BLOCKS[k].tc} TC"><i style="width:${pct(st.blocks[k], BLOCKS[k].tc)}%"></i></div>`).join('')
    + `<div class="dseg dseg-ex" style="flex:${EXTRA_TC}" title="GDTC + GDQP-AN: ${exTc} / ${EXTRA_TC} TC"><i style="width:${pct(exTc, EXTRA_TC)}%"></i></div>`;
  const blockRows = keys.map(k => { const b = BLOCKS[k], q = pct(st.blocks[k], b.tc); return `<div class="dblock">
      <div class="dbn"><b>${b.name}</b><span class="mut">${b.tc} TC${st.blocksRaw[k] > st.blocks[k] ? ` · đã học ${st.blocksRaw[k]}` : ''}</span></div>
      <div class="dbar"><i style="width:${q}%"></i></div>
      <div class="dbv"><b>${st.blocks[k]} / ${b.tc} TC</b><span class="mut">${q}%</span></div>
      <button class="dlink" data-block-go="${k}">Xem môn ›</button></div>`; }).join('');
  return `<div class="card dhero"><div class="row dtop"><span class="dlabel">Tiến độ tổng thể</span><span class="mut">${TOTAL_TC} TC chuyên môn + ${EXTRA_TC} TC GDTC, GDQP-AN</span></div>
    <div class="dhead"><span class="dpct">${p}%</span><span><b class="dfrac">${allTc} / ${goalTc} tín chỉ</b><br><span class="mut">Chuyên môn ${st.tc}/${TOTAL_TC} · GDTC + GDQP-AN ${exTc}/${EXTRA_TC}</span></span></div>
    <div class="dsegs">${seg}</div>
    <div class="dlegend">${keys.map(k => `<span>${BLOCKS[k].name} <b>${st.blocks[k]}/${BLOCKS[k].tc}</b></span>`).join('')}<span>GDTC + GDQP-AN <b>${exTc}/${EXTRA_TC}</b></span></div></div>
  <div class="dgrid3">
    <div class="card dstat"><div class="row dtop"><span class="dlabel">Tín chỉ tích lũy</span><span class="dico">TC</span></div>
      <div><span class="dnum">${allTc}</span> <span class="mut dden">/ ${goalTc} TC</span></div>
      <span class="mut">Gồm GDTC + GDQP-AN: ${exTc} TC</span></div>
    <div class="card dstat"><div class="row dtop"><span class="dlabel">ĐTB tích lũy (thang 10)</span><span class="dico">ĐTB</span></div>
      <div><span class="dnum">${st.avg10.toFixed(2)}</span> <span class="mut dden">/ 10</span>${st.N ? ` <span class="badge ${st.avg10 + EPS < PASS ? 'wn' : 'ok'}">${WHATIF.rank(st.avg10)}</span>` : ''}</div>
      <div class="dbar"><i style="width:${pct(st.avg10, 10)}%"></i></div>
      <span class="mut">Tính trên ${st.N} TC có điểm</span></div>
    <div class="card dstat"><div class="row dtop"><span class="dlabel">Điều kiện phụ</span><span class="mut">Bấm để đánh dấu</span></div>
      <div class="dchips">${EXTRAS.map(([k, name, tc]) => k === 'ngoai' ? langChip(S, ex[k]) : `<label class="dchip ${ex[k] ? 'on' : ''}" title="${esc(name)}${tc ? ` (${tc} TC)` : ''}"><input type="checkbox" data-extra="${k}" ${ex[k] ? 'checked' : ''} ${extraByCourse(S, k) ? 'disabled' : ''}>${ex[k] ? '✓' : '○'} ${EXTRA_SHORT[k][0]}${tc ? ` (${tc} TC)` : ''} · ${extraByCourse(S, k) ? 'Đạt học phần' : ex[k] ? EXTRA_SHORT[k][1] : 'Chưa đạt'}</label>`).join('')}</div>
      <span class="mut">GDTC, GDQP-AN: tick đạt sẽ cộng tín chỉ vào tiến độ (không tính vào ĐTB). Thể dục thêm ở tab Học phần và có điểm đạt thì tự ghi nhận.</span></div>
  </div>
  <div class="dgrid2">
    <div class="card"><h3 class="dh">Tiến độ 4 khối kiến thức</h3>${blockRows}</div>
    <div class="dcol">
      <div class="card"><div class="row dtop"><h3 class="dh">Cảnh báo tốt nghiệp</h3><span class="badge ${allOk ? 'ok' : 'wn'}">${allOk ? 'Đủ điều kiện' : 'Chưa đủ điều kiện'}</span></div>
        ${warn.map(([ok, t]) => `<div class="dwarn"><span class="dwi ${ok ? 'ok' : 'wn'}">${ok ? '✓' : '!'}</span><span>${t}</span></div>`).join('')}</div>
    </div>
  </div>`;
}

function viewCourses(S, f) {   // CN-01 + CN-02
  const all = listCourses(S), filtering = !!(f.q || f.block), n = semCount(S);
  const opt = (v, t, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`;
  let rows = '';
  for (const sem of termList(S)) {   // luôn hiện đủ các học kỳ (mặc định HK1–HK8), mỗi học kỳ có nút "Thêm học phần" ở cuối
    if (f.sem && sem != f.sem) continue;
    const summer = isSummer(sem);
    if (summer && !semUsed(S, sem)) {   // học kỳ hè sau mỗi năm: chưa có môn → chỉ là 1 thanh mỏng, bấm để chọn môn
      if (!filtering && !f.sem) rows += `<tr class="summer-bar"><td colspan="9">${summerBtn(sem)}</td></tr>`;
      continue;
    }
    const list = all.filter(c => c.sem === sem && matchQ(c, f.q) && (!f.block || c.block == f.block));
    // Lần học trước của môn đã chuyển sang kỳ sau (học lại / cải thiện) → dòng chỉ xem ở kỳ cũ
    // next = học kỳ của lần học KẾ TIẾP (lần sau trong lịch sử, hoặc lần hiện tại)
    const hist = all.flatMap(c => ((S.courses[c.id] || {}).history || []).map((h, i, a) => ({ c, h, next: i + 1 < a.length ? a[i + 1].sem : c.sem })).filter(x => x.h.sem === sem))
      .filter(({ c }) => matchQ(c, f.q) && (!f.block || c.block == f.block));
    if (filtering && !list.length && !hist.length) continue;   // đang tìm/lọc khối: ẩn học kỳ rỗng và nút thêm
    const load = Plan.load(S, sem), lim = PLAN_LIMITS;   // khối lượng học kỳ (không kể Anh văn/Thể dục, môn bỏ khỏi kế hoạch)
    const max = semMax(sem), loadTag = load > max ? `<span class="badge no">${load} / ${max} TC – vượt tối đa</span>`
      : load && load < lim.minimum && !summer ? `<span class="badge wn">${load} TC – dưới tối thiểu ${lim.minimum}</span>` : `<span class="mut">${load} / ${max} TC</span>`;
    rows += `<tr class="sem${summer ? ' sem-summer' : ''}"><td colspan="9">${summer ? '☀ ' : ''}${semName(sem)} <span class="sem-load">${loadTag}</span></td></tr>`;
    if (!list.length && !hist.length) rows += `<tr class="empty"><td colspan="9">Chưa có học phần.</td></tr>`;
    hist.forEach(({ c, h, next }) => {
      rows += `<tr class="crow hrow"><td class="code">${c.id}</td><td>${esc(c.name)}<br><span class="badge hist">Lần học ${semShort(h.sem)} · đã ${h.kind === 'improve' ? 'học cải thiện' : 'học lại'} ở ${semShort(next)}</span></td><td class="c">${c.tc}</td><td class="c">${typeChip(c.type)}</td>
      <td><span class="mut">Lần trước</span></td><td>${Grade.round1(h.score).toFixed(1)}</td><td>${gradeChip({ score: h.score })}</td><td></td><td></td></tr>`;
    });
    list.forEach(c => {
      const r = S.courses[c.id] || {}, st = r.status || '', off = !st && !Grade.hasScore(r), best = Grade.best(r);
      const past = (r.history || []).map(h => `<span class="badge hist" title="Điểm lần học trước, vẫn được giữ trong lịch sử. ĐTB lấy điểm lần học cuối.">Lần trước ${semShort(h.sem)}: ${Grade.round1(h.score).toFixed(1)}</span>`).join(' ');
      const cond = isCond(c) ? ' <span class="badge hist" title="Học phần điều kiện (CTĐT 7.1.5–7.1.6): không tính vào 138 TC và ĐTB">Không tính ĐTB</span>' : '', seq = Seq.block(S, c.id, sem);
      rows += `<tr class="crow"><td class="code">${c.id}</td><td>${esc(c.name)}${cond}${seq ? `<br><span class="badge no" title="${esc(seq)}">Cần học ${esc(Seq.name(SEQ[c.id]))} trước</span>` : ''}${past ? `<br>${past}` : ''}</td><td class="c">${c.tc}</td><td class="c">${typeChip(c.type)}</td>
      <td>${(() => { const x = STATUSES.find(a => a[0] === st) || STATUSES[0]; return `<button type="button" class="stbtn st-${x[2]}" data-stbtn="${c.id}" aria-haspopup="listbox" aria-expanded="false"><span class="dot"></span>${x[1]}</button>`; })()}</td>
      <td><input class="sc${off ? ' off' : ''}" type="number" min="0" max="10" step="0.1" data-sc="${c.id}" aria-label="Điểm ${c.id}" value="${Grade.hasCurrent(r) ? r.score : ''}" placeholder="${r.history && r.history.length ? 'Lần mới' : '0–10'}"></td><td>${gradeChip(r)}</td>
      <td><input class="tg" type="number" min="0" max="10" step="0.1" data-tg="${c.id}" aria-label="Điểm mục tiêu ${c.id}" value="${IMPROVE.hasTarget(r) ? r.target : ''}" placeholder="—">${best !== null && best < PASS ? (st !== 'retake' ? ' <span class="badge no" title="Điểm dưới 5.0: bắt buộc học lại">Học lại</span>' : '')
        : best !== null && IMPROVE.hasTarget(r) && Grade.round1(r.target) > best && st !== 'improve' ? ' <span class="badge wn" title="Điểm mục tiêu cao hơn điểm thật">Nên cải thiện</span>' : ''}</td>
      <td>${rmAgainBtn(S, c) || (c.added ? `<button class="pill rm" data-rm="${c.id}" title="Gỡ học phần này khỏi bảng">Gỡ</button>` : '')}</td></tr>`;
    });
    if (!filtering) rows += `<tr class="addrow"><td colspan="9"><button class="pill" data-add-sem="${sem}">+ Thêm học phần</button>${sem === n && n > MIN_SEM && !list.length && !hist.length ? ` <button class="pill rm" data-rm-term="1" title="Xóa học kỳ trống cuối cùng">Xóa Học kỳ ${n}</button>` : ''}</td></tr>`;
  }
  if (!filtering && !f.sem) rows += `<tr class="addrow"><td colspan="9">${n < MAX_SEM ? `<button class="pill" data-add-term="1">+ Thêm học kỳ ${n + 1}</button> <span class="mut">Dùng khi học quá ${MIN_SEM} học kỳ (tối đa ${MAX_SEM}).</span>` : `<span class="mut">Đã đạt tối đa ${MAX_SEM} học kỳ.</span>`}</td></tr>`;
  const fsel = (id, label, all, items, cur) => `<label class="fsel"><span class="fl">${label}</span><select id="${id}"><option value="">${all}</option>${items.map(([v, t]) => opt(v, t, cur)).join('')}</select></label>`;
  return `<div class="fbar"><label class="fsearch">${ICON_SEARCH}<input id="fq" placeholder="Tìm theo mã hoặc tên học phần…" value="${esc(f.q)}" autocomplete="off"></label>
    ${fsel('fsem', 'Học kỳ kiến nghị', `Tất cả (HK1 – HK${n})`, semList(S).map(i => [i, semName(i)]), f.sem)}
    ${fsel('fblock', 'Khối kiến thức', 'Tất cả khối kiến thức', Object.entries(BLOCKS).map(([k, b]) => [k, b.name]), f.block)}</div>
    <div id="ctable"><div class="card tw tcard"><table><tr class="hd"><th>Mã HP</th><th>Tên học phần</th><th class="c">TC</th><th class="c">Loại</th><th>Trạng thái</th><th>Điểm hệ 10</th><th>Điểm chữ</th><th>Điểm mục tiêu</th><th></th></tr>${rows || '<tr><td colspan="9">Không có học phần khớp bộ lọc.</td></tr>'}</table>
    <p class="mut foot"><b>BB</b> = Bắt buộc · <b>TC</b> = Tự chọn · Học lại / cải thiện: giữ điểm cũ trong lịch sử, tính điểm lần học cuối.</p></div></div>`;
}

function viewSchedule(S) {   // CN-06 – kế hoạch học phần theo học kỳ + lịch Portal
  const plan = Plan.analyze(S), all = listCourses(S);
  const semCard = (sem, item) => {
    const warnings = item.warnings.map(w => `<div class="dwarn"><span class="badge ${w.level}">${w.level === 'no' ? '!' : '·'}</span><span>${esc(w.text)}</span></div>`).join('');
    const rows = item.courses.map(c => `<div class="plan-course row"><span><b>${esc(c.name)}</b><br><span class="mut">${c.id} · ${c.tc} TC</span></span>
      <label class="mut">Học kỳ <select data-plan-sem="${c.id}" aria-label="Chuyển ${esc(c.name)} sang học kỳ">${semOpts(S, sem)}</select></label>
      ${rmAgainBtn(S, c) || (c.added ? `<button class="pill rm" data-rm="${c.id}" title="Gỡ học phần tự chọn">Gỡ</button>` : `<button class="pill" data-plan-remove="${c.id}" title="Bỏ môn khỏi kế hoạch, vẫn giữ trong tiến độ học tập">Bỏ khỏi KH</button>`)}</div>`).join('') || '<p class="mut">Chưa có học phần trong kỳ này.</p>';
    const width = Math.min(100, Math.round(item.credits / semMax(sem) * 100));
    return `<div class="card plan-semester${isSummer(sem) ? ' plan-summer' : ''}"><div class="row"><h3>${isSummer(sem) ? '☀ ' : ''}${semName(sem)}</h3><button class="pill" data-add-sem="${sem}">+ Thêm môn</button></div>
      <div class="dhead"><b>${item.credits} TC</b><span class="mut">${isSummer(sem) ? `/ tối đa ${PLAN_LIMITS.summer} TC · không bắt buộc` : `/ ${PLAN_LIMITS.minimum}–${PLAN_LIMITS.maximum} TC mỗi học kỳ`}${item.condCredits ? ` · gồm ${item.condCredits} TC Anh văn, Thể dục` : ''}${item.pastCredits ? ` · gồm ${item.pastCredits} TC lần học trước (đã học lại / cải thiện ở kỳ sau)` : ''}</span></div><div class="dbar"><i style="width:${width}%"></i></div>
      ${warnings ? `<div class="plan-warnings">${warnings}</div>` : '<p class="mut">Không có cảnh báo.</p>'}${rows}</div>`;
  };
  // Gom 2 học kỳ thành 1 năm học (HK1–HK2 = Năm 1 …), mỗi năm một hàng 2 cột; học kỳ hè (nếu có môn) nằm cuối năm
  const nSem = semCount(S), START_YEAR = 2026;
  const semesterCards = Array.from({ length: Math.ceil(nSem / 2) }, (_, y) => {
    const pair = [2 * y + 1, 2 * y + 2].filter(s => s <= nSem), hs = 2 * y + 2.5, hasSummer = pair.length === 2, summerOn = hasSummer && !!plan.semesters[hs];
    const terms = summerOn ? [...pair, hs] : pair, tc = terms.reduce((n, s) => n + plan.semesters[s].credits, 0);
    return `<section class="plan-year"><div class="plan-year-h"><h3>Năm học ${y + 1} <span class="mut">(${START_YEAR + y} – ${START_YEAR + y + 1})</span></h3><span class="mut">${terms.map(semShort).join(' · ')} · ${tc} TC</span></div>
      <div class="grid plan-grid plan-year-grid">${pair.map(s => semCard(s, plan.semesters[s])).join('')}</div>
      ${summerOn ? `<div class="plan-summer-wrap">${semCard(hs, plan.semesters[hs])}</div>` : hasSummer ? `<div class="plan-summer-wrap">${summerBtn(hs)}</div>` : ''}</section>`;
  }).join('');
  const unplanned = plan.unplanned.length ? `<div class="card plan-unplanned"><h3>Học phần chưa xếp vào kế hoạch</h3>${plan.unplanned.map(c => `<div class="plan-course row"><span><b>${esc(c.name)}</b><br><span class="mut">${c.id} · ${c.tc} TC</span></span>
    <label class="mut">Học kỳ <select data-restore-sem="${c.id}" aria-label="Học kỳ để xếp lại ${esc(c.name)}">${semOpts(S, c.sem)}</select></label><button class="pill" data-plan-include="${c.id}">Thêm lại</button></div>`).join('')}</div>` : '';
  // Chỉ cho chọn môn đang học: trạng thái "Đang học", hoặc Học lại / Học cải thiện chưa có điểm lần mới
  const studying = all.filter(c => { const r = S.courses[c.id]; return r && (r.status === 'doing' || ((r.status === 'retake' || r.status === 'improve') && !Grade.hasCurrent(r))); });
  const items = S.schedule.map((e, i) => ({ ...e, i })), clash = Sched.clashSet(S.schedule), cn = id => (all.find(c => c.id === id) || {}).name || id;
  const scheduledBar = Math.min(100, Math.round(plan.plannedCredits / TOTAL_TC * 100));
  return `<div class="card plan-overview"><div class="row"><div><h3>Kế hoạch tín chỉ theo học kỳ</h3><span class="mut">Mặc định theo <a href="${CTDT_TTNT_2025.url}" target="_blank" rel="noopener" title="Tài liệu trên website Trường — cần kết nối mạng">${CTDT_TTNT_2025.title}</a> <span class="mut net-note">(cần mạng)</span>. Có thể điều chỉnh để lập kế hoạch cá nhân.</span></div><b>${plan.plannedCredits} / ${TOTAL_TC} TC</b></div>
    <div class="dbar"><i style="width:${scheduledBar}%"></i></div><p class="mut">Đã xếp ${plan.plannedCredits} TC · yêu cầu tốt nghiệp ${TOTAL_TC} TC. Khối lượng mỗi học kỳ: tối thiểu ${PLAN_LIMITS.minimum} TC, tối đa ${PLAN_LIMITS.maximum} TC (tính cả Anh văn, Thể dục); học kỳ hè không bắt buộc, tối đa ${PLAN_LIMITS.summer} TC. Cảnh báo vàng về học phần học trước chỉ là gợi ý, không phải điều kiện đăng ký; ${CTDT_TTNT_2025.note}</p></div>
    ${unplanned}${semesterCards}
    <div class="card"><h3>Lịch học trong tuần</h3>${studying.length ? '' : '<p class="mut">Chưa có môn "Đang học". Đặt trạng thái ở tab Học phần trước.</p>'}<div class="sform">
    <select id="sc-course" aria-label="Học phần đang học" ${studying.length ? '' : 'disabled'}>${studying.map(c => `<option value="${c.id}">${c.id} – ${esc(c.name)}</option>`).join('') || '<option value="">Chưa có môn đang học</option>'}</select>
    <select id="sc-day" aria-label="Thứ">${DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select>
    <select id="sc-type" aria-label="Loại buổi học">${Object.entries(CLASS_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <label class="sfl"><span class="mut">Tiết bắt đầu</span><input type="number" id="sc-start" min="1" max="${periodCount('Nguyễn Văn Cừ')}" step="1" value="1" aria-label="Tiết bắt đầu"></label><label class="sfl"><span class="mut">Số tiết</span><input type="number" id="sc-len" min="1" max="${MAX_LEN}" step="1" value="3" aria-label="Số tiết"></label></div>
    <div class="row"><span class="mut">Cơ sở Nguyễn Văn Cừ: tiết 1–${periodCount('Nguyễn Văn Cừ')} · tối đa ${MAX_LEN} tiết/buổi.</span><button class="pill sadd" id="sc-add" ${studying.length ? '' : 'disabled'}>Thêm buổi học</button></div><p class="sc-err" id="sc-err" role="alert"></p></div>
    ${clash.size ? `<div class="card"><div class="dwarn"><span class="badge no">!</span><span>Có ${clash.size} buổi học bị trùng giờ (đánh dấu đỏ).</span></div></div>` : ''}
    <div class="grid">${DAYS.map((d, di) => `<div class="card"><h3>${d}</h3>${items.filter(e => e.day == di).sort((a, b) => a.start - b.start).map(e => `<div class="row${clash.has(e.i) ? ' sclash' : ''}"><span><b>${esc(cn(e.course))}</b> <span class="badge ty-${e.type || 'lt'}">${CLASS_TYPES[e.type] || CLASS_TYPES.lt}</span>${clash.has(e.i) ? ' <span class="badge no">Trùng tiết</span>' : ''}<br><span class="mut">${Sched.label(e)} · tiết ${e.start}–${Math.floor(e.start) + e.len - 1} · ${esc(e.campus)}${e.migrated ? ' <span class="badge wn" title="Buổi học được chuyển từ cơ sở cũ khi nhập dữ liệu; giờ tính theo bảng tiết Nguyễn Văn Cừ">Chuyển từ cơ sở cũ — kiểm tra lại giờ</span>' : ''}</span></span><button class="pill" data-del="${e.i}">Xóa</button></div>`).join('') || '<span class="mut">Chưa có lịch.</span>'}</div>`).join('')}</div>`;
}

// ---- CN-07: Mô phỏng điểm — bố cục 1 cột: Mục tiêu → Kết quả → Bảng nhập điểm → Kịch bản → Gợi ý cải thiện ----
function viewWhatifResults(S, st, W) {
  const all = studyCourses(S), pr = WHATIF.predict(st, W.assumed, all, S.courses, W.sem);
  const need = WHATIF.need(st, W.target, { scope: W.scope, semester: W.sem, assumed: W.assumed, list: all, courses: S.courses });
  const needStatus = { safe: ['ok', 'An toàn'], effort: ['wn', 'Cần cố gắng'], risk: ['no', 'Rủi ro cao'], impossible: ['no', 'Bất khả thi'] };
  // Không còn tín chỉ trống để tính → thẻ báo Đã đạt / Không đạt thay vì hiện ĐTBTL như một "điểm cần đạt"
  const status = need.done ? (need.ok ? ['ok', 'Đã đạt'] : ['no', 'Không đạt']) : needStatus[need.status] || ['wn', 'Chọn học kỳ'];
  // Lời giải thích bằng câu đầy đủ: mục tiêu là ĐTBTL tại mốc nào, các môn nào còn trống, cần trung bình bao nhiêu
  const T = (+W.target).toFixed(1), goal = (Object.entries(WHATIF.targets).find(([, v]) => v === +W.target) || [''])[0];
  const when = W.scope === 'semester' ? `đến hết ${semName(W.sem)}` : 'khi tốt nghiệp';
  const aim = `Để ĐTBTL ${when} đạt <b>${T}</b>${goal ? ` (${goal})` : ''}`;
  const rest = `các môn chưa có điểm${W.scope === 'semester' ? ` của ${semShort(W.sem)}` : ''} (${need.R} TC)`;
  const needText = need.status === 'select-term' ? 'Chọn một học kỳ ở bảng điểm để tính mục tiêu cuối kỳ.'
    : need.done ? `${W.scope === 'semester' ? `Các môn của ${semShort(W.sem)} đều đã có điểm` : 'Đã đủ tín chỉ tốt nghiệp'}, nên ĐTBTL ${when} là <b>${need.x.toFixed(2)}</b> ${need.ok ? '≥' : '<'} mục tiêu ${T}.`
      : !need.ok ? `${aim}, ${rest} phải trung bình ${need.x.toFixed(2)} — vượt quá 10 điểm nên không thể đạt.`
        : `${aim}, ${rest} cần trung bình ít nhất <b>${need.x.toFixed(2)}</b>${need.raw < WHATIF.FLOOR ? ' (chỉ cần qua môn là đủ)' : need.status === 'risk' ? ' — mức rất cao' : ''}.${W.scope !== 'semester' && pr.skipped ? ' Môn dự kiến dưới 5.0 phải học lại nên vẫn nằm trong số tín chỉ này.' : ''}`;
  const periodText = W.sem ? `${semShort(W.sem)}: ${pr.termAvg10 === null ? 'chưa có điểm dự kiến' : `trên ${pr.termCredits} TC`}` : 'Chọn học kỳ để xem ĐTB riêng của kỳ.';
  const probation = pr.tcAll > 0 && pr.avgAll + EPS < AVG_MIN;   // ĐTB gồm cả môn rớt (kể cả điểm thử)
  const progress = Math.min(100, Math.round((st.tc + pr.added) / TOTAL_TC * 100));
  return `<div class="wf-results">
    <div class="card wf-main"><div class="row"><h3>Điểm cần đạt cho mục tiêu</h3>${need.done ? '' : `<span class="badge ${status[0]}">${status[1]}</span>`}</div><div class="big">${need.status === 'select-term' ? '—' : need.done ? `${need.x.toFixed(2)} <span class="badge ${status[0]}">${status[1]}</span>` : need.ok ? need.x.toFixed(2) : 'Không khả thi'}</div><span class="mut">${needText}</span></div>
    <div class="card"><h3>ĐTBTL tích lũy dự báo</h3><div class="big">${pr.avg.toFixed(2)} <span class="badge ${!pr.tc || pr.avg + EPS < PASS ? 'wn' : 'ok'}">${pr.rank}</span></div><span class="mut">Hiện tại ${st.avg10.toFixed(2)} · tính trên ${pr.tc} TC có điểm</span>
      ${probation ? `<p><span class="badge no">ĐTB gồm môn rớt ${pr.avgAll.toFixed(2)}, dưới ${AVG_MIN.toFixed(1)}</span></p>` : ''}${pr.skipped ? `<p class="mut">${pr.skipped} điểm giả định dưới ${PASS.toFixed(1)} không được tính tích lũy.</p>` : ''}</div>
    <div class="card"><h3>ĐTB học kỳ đang chọn</h3><div class="big">${W.sem && pr.termAvg10 !== null ? pr.termAvg10.toFixed(2) : '—'}</div><span class="mut">${periodText}</span></div>
    <div class="card"><div class="row"><h3>Kết quả mô phỏng</h3><span class="badge ${pr.tcAll === 0 ? 'wn' : probation ? 'no' : 'ok'}">${pr.tcAll === 0 ? 'Chưa đủ dữ liệu' : probation ? 'Cần theo dõi học vụ' : 'Đạt ngưỡng ' + AVG_MIN.toFixed(1)}</span></div>
      <div class="dhead"><b>${st.tc + pr.added} / ${TOTAL_TC} TC dự kiến</b><span class="mut">${progress}%</span></div><div class="dbar"><i style="width:${progress}%"></i></div></div>
  </div>`;
}

function viewWhatif(S, st, W) {   // CN-07 – giả định cập nhật tức thì, không đổi điểm thật
  const all = studyCourses(S), pending = all.filter(c => WHATIF.pending(c, S.courses) && (!W.sem || String(c.sem) === String(W.sem)));
  const rows = pending.map(c => {
    const v = W.assumed[c.id], rangeValue = v === '' || v === undefined ? 0 : Math.min(10, Math.max(0, +v));
    return `<tr data-assumption-row="${c.id}"><td>${c.id}</td><td>${esc(c.name)}</td><td>${c.tc}</td><td><div class="wf-score-control">
      <input type="range" min="0" max="10" step="0.1" value="${rangeValue}" data-as-range="${c.id}" aria-label="Thanh trượt điểm dự kiến ${esc(c.name)}">
      <input type="number" min="0" max="10" step="0.1" data-as="${c.id}" value="${v ?? ''}" aria-label="Điểm dự kiến ${esc(c.name)}" placeholder="0–10"></div></td>
      <td data-grade-preview="${c.id}">${v !== undefined && v !== '' ? gradeChip({ score: v }) : '—'}</td></tr>`;
  }).join('');
  const scenarios = (S.scenarios || []).map(x => `<option value="${esc(x.id)}" ${W.selectedScenario === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
  return `<div class="wf">
    <div class="note">Chế độ thử: không thay đổi điểm thật.</div>
    <div class="card wf-goal"><h3><span class="wf-step">1</span>Mục tiêu ĐTB tích lũy</h3>
      <div class="targets" id="wfTargets">${Object.entries(WHATIF.targets).map(([name, score]) => `<button type="button" data-target="${score}" class="${+W.target === score ? 'on' : ''}"><b>${name}</b> <span class="mut">≥ ${score.toFixed(1)}</span></button>`).join('')}</div>
      <div class="row wf-goal-in"><label>Mục tiêu hệ 10 <input id="wgTarget" type="number" min="5" max="10" step="0.1" value="${W.target}"></label><label>Thời điểm <select id="wgScope"><option value="graduation" ${W.scope !== 'semester' ? 'selected' : ''}>Đến khi tốt nghiệp (${TOTAL_TC} TC)</option><option value="semester" ${W.scope === 'semester' ? 'selected' : ''}>${W.sem ? `Đến hết ${semName(W.sem)}` : 'Đến hết học kỳ đang chọn'}</option></select></label></div></div>
    <div id="wfLiveResults" aria-live="polite">${viewWhatifResults(S, st, W)}</div>
    <div class="card tw wf-input"><div class="row"><h3><span class="wf-step">2</span>Bảng mô phỏng điểm</h3>${semSel('wSem', W.sem)}</div>
      <table><tr><th>Mã HP</th><th>Tên học phần</th><th>TC</th><th>Điểm dự kiến</th><th>Điểm chữ</th></tr>${rows || `<tr><td colspan="5">${W.sem ? `${semName(W.sem)} không có môn chưa đạt hoặc đang chờ điểm.` : 'Không có học phần chờ mô phỏng.'}</td></tr>`}</table>
      <button class="pill" id="wReset">Đặt lại điểm mô phỏng</button></div>
    <div class="card wf-scn"><h3><span class="wf-step">3</span>Kịch bản</h3>
      <div class="wf-scn-grid">
        <div class="row"><select id="wfScenario" aria-label="Chọn kịch bản đã lưu"><option value="">Kịch bản mới</option>${scenarios}</select><button class="pill" id="wfDeleteScenario" ${W.selectedScenario ? '' : 'disabled'}>Xóa</button></div>
        <div class="row"><input id="wfScenarioName" maxlength="48" placeholder="Tên kịch bản, ví dụ: Săn học bổng" value="${esc(W.scenarioName || '')}" aria-label="Tên kịch bản"></div>
      </div>
      <div class="row wf-btns"><button class="pill" id="wfSaveScenario">Lưu thành bản mới</button><button class="pill" id="wfUpdateScenario" ${W.selectedScenario ? '' : 'disabled'}>Cập nhật bản đã chọn</button><button class="pill" id="wfShare">Xuất thẻ tóm tắt</button></div></div>
    ${viewImprove(S, st)}</div>`;
}

// Hộp chọn học kỳ khi chuyển trạng thái sang Học lại / Học cải thiện (hiện giữa màn hình)
function viewAgainDialog(S, AG) {
  if (!AG.open) return '';
  const c = listCourses(S).find(x => x.id === AG.id), r = S.courses[AG.id];
  if (!c || !r) return '';
  const title = AG.kind === 'retake' ? 'Học lại' : 'Học cải thiện';
  const opts = termsUpTo(MAX_SEM).filter(s => s > c.sem), def = opts.find(s => !isSummer(s));   // mặc định: học kỳ chính kế tiếp
  return `<div class="mbg ag-bg"><div class="modal ag-modal" role="dialog" aria-modal="true" aria-labelledby="agTitle" tabindex="-1">
    <div class="mh"><div><h3 id="agTitle">${title}: ${esc(c.name)}</h3><span class="mut">${c.id} · ${c.tc} TC</span></div><button class="pill" data-ag-cancel aria-label="Đóng">✕</button></div>
    <div class="mb">
      <p class="mut">Lần trước: <b>${semShort(c.sem)}</b> · điểm <b>${Grade.round1(r.score).toFixed(1)}</b> (vẫn được giữ trong lịch sử; khi có điểm lần mới, ĐTB lấy điểm lần mới kể cả khi thấp hơn).</p>
      <label class="ag-field"><span>Học kỳ muốn ${title.toLowerCase()}</span>
        <select id="agSem">${opts.map(s => `<option value="${s}" ${s === def ? 'selected' : ''}>${semName(s)}</option>`).join('')}</select></label>
      <span class="mut">Có thể chọn học kỳ hè để ${title.toLowerCase()}.</span>
      <p class="sc-err" id="agErr" role="alert"></p>
      <div class="row ag-btns"><button class="pill" data-ag-cancel>Hủy</button><button class="pill ag-ok" data-ag-ok>Xác nhận</button></div>
    </div></div></div>`;
}

function viewShareModal(S, st, W) {
  if (!W.shareOpen) return '';
  const all = studyCourses(S), pr = WHATIF.predict(st, W.assumed, all, S.courses, W.sem);
  const need = WHATIF.need(st, W.target, { scope: W.scope, semester: W.sem, assumed: W.assumed, list: all, courses: S.courses });
  const title = W.scenarioName || 'Kịch bản hiện tại';
  const needLabel = need.status === 'select-term' ? 'Chọn học kỳ để tính' : need.ok ? `Cần đạt ${need.x.toFixed(2)} điểm TB` : 'Mục tiêu chưa khả thi';
  return `<div class="mbg wf-modal-bg"><div class="modal wf-share-modal" role="dialog" aria-modal="true" aria-labelledby="wfShareTitle" tabindex="-1">
    <div class="mh"><div><h3 id="wfShareTitle">Thẻ tóm tắt mô phỏng</h3><span class="mut">Có thể tải thành ảnh PNG để chia sẻ.</span></div><button class="pill" data-share-close aria-label="Đóng">✕</button></div>
    <div class="mb"><div class="card wf-share-card"><span class="mut">K2026 · TRÍ TUỆ NHÂN TẠO</span><h2>${esc(title)}</h2><div class="big wf-share-score">${pr.avg.toFixed(2)} <small>ĐTBTL / 10</small></div>
      <p>Xếp loại: <b>${esc(pr.rank)}</b></p><p>${W.sem ? `ĐTB ${semShort(W.sem)}: ${pr.termAvg10 === null ? '—' : pr.termAvg10.toFixed(2)}` : 'Mô phỏng nhiều học kỳ'}</p><p>Mục tiêu ${W.target.toFixed(1)} · ${esc(needLabel)}</p></div>
      <div class="row"><button class="pill" data-share-close>Đóng</button><button class="pill" id="wfDownloadCard">Tải ảnh PNG</button></div></div></div></div>`;
}

// Ô chọn học kỳ nhỏ ở góc phải tiêu đề thẻ
const semSel = (id, cur) => `<select id="${id}" aria-label="Chọn học kỳ" style="width:auto"><option value="">Tất cả HK</option>${semList(S).map(i => `<option value="${i}" ${String(cur) === String(i) ? 'selected' : ''}>${semName(i)}</option>`).join('')}</select>`;

function viewImprove(S, st) {   // Gợi ý học cải thiện theo điểm mục tiêu từng môn – chỉ mô phỏng
  const r = IMPROVE.suggest(S, st), d = v => (v >= 0 ? '+' : '') + v.toFixed(2);
  const head = '<div class="row"><h3>Gợi ý học cải thiện</h3><span class="mut">Theo điểm mục tiêu từng môn (tab Học phần)</span></div>';
  if (!r.list.length) return `<div class="card" style="margin-top:14px">${head}<p class="mut">Chưa có môn nào có điểm mục tiêu cao hơn điểm thật. Nhập <b>Điểm mục tiêu</b> cho từng môn ở tab Học phần để nhận gợi ý.</p><button class="pill" data-go="courses">Mở tab Học phần</button></div>`;
  const rows = r.list.map(x => `<tr><td>${esc(x.name)}${x.failed ? ' <span class="badge no">Học lại</span>' : ''}</td><td class="c">${semShort(x.sem)}</td><td class="c">${x.tc}</td>
    <td>${x.old.toFixed(1)} · ${gradeChip({ score: x.old })}</td><td><b>${x.target.toFixed(1)}</b> · ${gradeChip({ score: x.target })}</td>
    <td>+${(x.target - x.old).toFixed(1)}</td><td>${d(x.d10)}</td></tr>`).join('');
  return `<div class="card" style="margin-top:14px">${head}
    <p class="mut">Các môn có điểm mục tiêu cao hơn điểm thật.</p>
    <div class="tw"><table><tr><th>Tên học phần</th><th class="c">HK</th><th class="c">TC</th><th>Điểm thật</th><th>Điểm mục tiêu</th><th>Cần tăng</th><th>ĐTBTL tăng</th></tr>${rows}</table></div>
    <p>Nếu học cải thiện cả ${r.list.length} môn đạt điểm mục tiêu: ĐTBTL ${st.avg10.toFixed(2)} → <b>${r.avg10.toFixed(2)}</b> <span class="badge ${r.avg10 + EPS < PASS ? 'wn' : 'ok'}">${r.rank}</span></p></div>`;
}

function viewData(S) {   // CN-04 + CN-05
  return `<div class="card"><h3>Quản lý dữ liệu cá nhân</h3><p class="mut">Dữ liệu lưu trên thiết bị của bạn, không cần kết nối mạng.</p>
  <div class="grid"><div class="card"><span class="mut">Tín chỉ tích lũy</span><br><b>${computeStats(S).tc} / ${TOTAL_TC} TC</b></div><div class="card"><span class="mut">Học phần đã lưu</span><br><b>${Object.keys(S.courses).length} môn</b></div>
  <div class="card"><span class="mut">Dung lượng</span><br><b>${Store.size()} KB</b></div><div class="card"><span class="mut">Lưu trên trình duyệt gần nhất</span><br><b>${S.savedAt ? new Date(S.savedAt).toLocaleString('vi-VN') : 'Chưa có'}</b></div></div></div>
  <div class="grid"><div class="card"><h3>Nguồn lộ trình</h3><p class="mut"><a href="${CTDT_TTNT_2025.url}" target="_blank" rel="noopener" title="Tài liệu trên website Trường — cần kết nối mạng">${CTDT_TTNT_2025.title}</a> <span class="mut net-note">(cần mạng)</span>. ${CTDT_TTNT_2025.note}</p></div>
  <div class="card"><h3>Gợi ý học phần học trước</h3><p class="mut"><a href="${STUDY_GUIDANCE_SOURCE.url}" target="_blank" rel="noopener" title="Tài liệu trên website Trường — cần kết nối mạng">${STUDY_GUIDANCE_SOURCE.title}</a> <span class="mut net-note">(cần mạng)</span>. ${STUDY_GUIDANCE_SOURCE.note}</p></div>
  <div class="card"><h3>Chế độ giao diện</h3><p class="mut">Sáng (Navy / Slate Gray) hoặc tối (Dark Slate).</p><button class="pill" id="btnTheme2">Đổi giao diện</button></div>
  <div class="card"><h3>Xuất dữ liệu</h3><p class="mut">Tải file student_k2026.json về máy.</p><button class="pill" id="btnExport2">Tải file .json</button></div>
  <div class="card"><h3>Nhập dữ liệu</h3><p class="mut">Khôi phục từ file sao lưu. Nhập sẽ <b>ghi đè toàn bộ</b> dữ liệu hiện tại — xem hướng dẫn bên dưới.</p><label class="btn" for="fileImport">Chọn file .json</label></div>
  ${Store.backup() ? `<div class="card"><h3>Bản gốc trước khi chuẩn hóa</h3><p class="mut">Dữ liệu lưu ngày ${new Date(Store.backup().at).toLocaleString('vi-VN')} bị hỏng hoặc phải sửa khi mở ứng dụng. Bản gốc được giữ lại để bạn tự kiểm tra hoặc khôi phục.</p><button class="pill" id="btnBackup">Tải bản gốc</button></div>` : ''}
  <div class="card"><h3>Đặt lại dữ liệu</h3><p class="mut">Xóa toàn bộ điểm đã nhập. Có thể bấm Hoàn tác ngay sau đó.</p><button class="pill danger" id="btnReset2">Đặt lại dữ liệu</button></div></div>
  <div class="card jsonguide"><h3>Hướng dẫn file sao lưu .json</h3>
    <ol>
      <li><b>Lấy file ở đâu?</b> Bấm <b>Tải file .json</b>. Trình duyệt tải về file <code>student_k2026.json</code>. Không cần tự tạo file.</li>
      <li><b>Dùng để làm gì?</b> Sao lưu định kỳ, hoặc chuyển dữ liệu sang máy / trình duyệt khác: mở ứng dụng ở máy mới → <b>Chọn file .json</b> → chọn file vừa tải.</li>
      <li><b>File hợp lệ</b> phải được xuất từ ứng dụng này và có <code>"version": "${VERSION}"</code>. File khác (bảng điểm Portal, Excel, file tự viết sai cấu trúc) sẽ bị từ chối, dữ liệu hiện tại được giữ nguyên.</li>
      <li><b>Sau khi nhập</b>, toàn bộ điểm, kế hoạch, lịch học và kịch bản hiện có bị thay bằng nội dung file.</li>
    </ol>
    <details><summary>File chứa những gì?</summary>
      <table><tr><th>Trường</th><th>Nội dung</th></tr>
        <tr><td><code>version</code></td><td>Phiên bản dữ liệu, phải là "${VERSION}"</td></tr>
        <tr><td><code>courses</code></td><td>Theo từng mã học phần: trạng thái, điểm hệ 10 lần hiện tại, điểm mục tiêu, lịch sử các lần học lại / cải thiện</td></tr>
        <tr><td><code>extras</code></td><td>Điều kiện phụ: Thể dục 1, Thể dục 2, GDQP-AN, Ngoại ngữ (true = đạt)</td></tr>
        <tr><td><code>lang</code></td><td>Chứng chỉ ngoại ngữ đã nhập: loại chứng chỉ, điểm / cấp độ và ngày cấp <code>date</code> (hạn và kết quả Đạt / Chưa đạt được tính lại khi mở file)</td></tr>
        <tr><td><code>added</code></td><td>Học phần tự chọn đã thêm và học kỳ của chúng</td></tr>
        <tr><td><code>planSem</code>, <code>planExcluded</code>, <code>semCount</code></td><td>Kế hoạch học kỳ: môn đã chuyển kỳ, môn bỏ khỏi kế hoạch, số học kỳ</td></tr>
        <tr><td><code>schedule</code></td><td>Lịch học: môn, thứ, cơ sở, loại buổi (LT/TH/BT), tiết bắt đầu, số tiết</td></tr>
        <tr><td><code>scenarios</code></td><td>Kịch bản mô phỏng điểm đã lưu</td></tr>
        <tr><td><code>theme</code>, <code>savedAt</code></td><td>Chế độ giao diện, thời điểm lưu gần nhất</td></tr>
      </table>
      <pre>{ "version": "${VERSION}",
  "courses": { "MTH00021": { "status": "done", "score": 8.5 } },
  "extras": { "gdtc1": true, "gdtc2": false, "gdqp": false, "ngoai": false },
  "added": [], "schedule": [], "scenarios": [] }</pre>
    </details></div>`;
}
