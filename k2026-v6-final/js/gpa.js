// 3.4: Tính điểm trung bình (ĐTB) & tín chỉ tích lũy THEO TỪNG HỌC KỲ — mở rộng CN-03
// Không đụng DOM khi tính, không ghi vào state. Dùng lại đúng quy tắc của grading.js
// (Grade.accumulated / Grade.passed / Grade.round1) nên số liệu luôn khớp Dashboard.
// Nạp SAU js/grading.js:  <script src="js/gpa.js"></script>
const TermStats = {
  // Học phần "có phát sinh" trong kỳ: đã chọn trạng thái (đang học / đã xong / học lại) hoặc đã có điểm
  active: r => !!r && (!!r.status || Grade.hasScore(r)),

  // Trả về { rows, last }. rows = các học kỳ đã có học phần phát sinh, theo thứ tự HK1 → HK8.
  // Mỗi học phần có thể có nhiều lần học: các lần trước (r.history, mỗi lần ở học kỳ riêng) + lần hiện tại (ở c.sem).
  attempts(c, r) {
    if (!r) return [];
    const past = (r.history || []).map(h => ({ sem: h.sem, score: h.score, status: 'done', past: true }));
    return TermStats.active(r) ? past.concat({ sem: c.sem, score: r.score, status: r.status }) : past;
  },
  // Trạng thái học phần tính ĐẾN HẾT học kỳ sem: chỉ các lần học ≤ sem, điểm chính thức theo SCORE_RULE
  // strict = true: chỉ tính các lần học TRƯỚC kỳ sem (kỳ liền trước có thể là học kỳ hè .5)
  upTo(c, r, sem, strict = false) {
    const done = TermStats.attempts(c, r).filter(a => strict ? a.sem < sem : a.sem <= sem);
    if (!done.length) return null;
    const cur = done.find(a => !a.past);
    return { status: cur ? cur.status : 'done', score: cur ? cur.score : null, history: done.filter(a => a.past) };
  },
  compute(state) {
    const all = studyCourses(state), rows = [];   // Anh văn / Thể dục không vào ĐTB học kỳ
    let prev = null;
    for (const sem of semList(state)) {
      let registered = 0, earned = 0, failedTc = 0, S = 0, N = 0, SA = 0, NA = 0;
      // 1) Số liệu RIÊNG học kỳ: tính từng lần học diễn ra trong kỳ này
      all.forEach(c => {
        const r = state.courses[c.id], before = TermStats.upTo(c, r, sem, true);
        TermStats.attempts(c, r).filter(a => a.sem === sem).forEach(a => {
          const one = { status: a.status, score: a.score };
          registered += c.tc;
          if (Grade.hasScore(one) && !Grade.passed(one)) failedTc += c.tc;   // lần học này chưa đạt (< 5,0)
          if (Grade.hasScore(one)) { NA += c.tc; SA += Grade.best(one) * c.tc; }   // ĐTB HK gồm cả môn rớt (Điều 14.2c: gồm cả điểm cải thiện)
          if (!Grade.accumulated(one)) return;
          // TC đạt của kỳ = tín chỉ MỚI tích lũy trong kỳ: môn đã đạt ở kỳ trước (học cải thiện) không cộng lại
          if (!(before && Grade.accumulated(before))) earned += c.tc;
          if (Grade.hasScore(one)) { const s = Grade.best(one); N += c.tc; S += s * c.tc; }
        });
      });
      if (!registered) continue;                                          // học kỳ chưa có gì → bỏ qua
      // 2) Tích lũy đến hết kỳ này: mỗi môn lấy điểm chính thức (lần học cuối ≤ kỳ này, theo SCORE_RULE)
      let cS = 0, cN = 0, cTC = 0;
      all.forEach(c => {
        const upto = TermStats.upTo(c, state.courses[c.id], sem);
        if (!upto || !Grade.accumulated(upto)) return;
        cTC += c.tc;
        if (Grade.hasScore(upto)) { const s = Grade.best(upto); cN += c.tc; cS += s * c.tc; }
      });
      const row = {
        sem, registered, earned, failedTc, N,
        avg10: NA ? SA / NA : null,                                       // ĐTB học kỳ (hệ 10) — tính CẢ môn dưới 5.0 (Điều 15a)
        cumEarned: cTC,
        cumAvg10: cN ? cS / cN : null                                     // ĐTB tích lũy đến hết kỳ này
      };
      row.cumN = cN;
      row.rank = row.avg10 === null ? '' : WHATIF.rank(row.avg10);
      row.delta = prev && row.cumAvg10 !== null && prev.cumAvg10 !== null ? row.cumAvg10 - prev.cumAvg10 : null;
      row.avgAll = row.avg10;
      row.warning = row.avg10 !== null && row.avg10 + EPS < AVG_MIN;      // ĐTB HK (gồm môn rớt) dưới 5.0
      rows.push(row); prev = row;
    }
    return { rows, last: rows.length ? rows[rows.length - 1] : null };
  }
};

// Giao diện (cùng lớp CSS với các thẻ Dashboard: .card, .tw, table, .badge, .mut, .dh)
function viewGpaTerms(S) {
  const { rows } = TermStats.compute(S), f = (v, d = 2) => v === null ? '—' : v.toFixed(d);
  const trend = d => d === null ? '—' : Math.abs(d) < 0.005 ? '＝ 0.00' : d > 0 ? `<span class="badge ok">▲ +${d.toFixed(2)}</span>` : `<span class="badge no">▼ ${d.toFixed(2)}</span>`;
  const body = rows.map(r => `<tr>
      <td><b>${semShort(r.sem)}</b></td><td class="c">${r.registered}</td>
      <td class="c">${r.earned}${r.failedTc ? ` <span class="badge no" title="Tín chỉ của lần học chưa đạt (dưới 5,0) trong kỳ">Chưa đạt: ${r.failedTc} TC</span>` : ''}</td>
      <td class="c">${f(r.avg10)}${r.warning ? ' <span class="badge no" title="ĐTB học kỳ tính cả môn rớt: ' + r.avgAll.toFixed(2) + ', dưới ' + AVG_MIN.toFixed(1) + '">!</span>' : ''}</td>
      <td>${r.rank || '—'}</td>
      <td class="c"><b>${f(r.cumAvg10)}</b></td><td class="c">${trend(r.delta)}</td></tr>`).join('');
  return `<div class="card"><div class="row"><h3 class="dh">ĐTB &amp; tín chỉ theo học kỳ</h3><span class="mut">Thang 10 · ĐTB học kỳ tính cả môn dưới 5.0, ĐTB tích lũy chỉ tính môn đạt</span></div>
    ${rows.length ? `<div class="tw"><table><tr><th>Học kỳ</th><th title="Tổng TC các học phần đã chọn trạng thái trong kỳ">TC đăng ký</th><th>TC đạt</th><th>ĐTB học kỳ</th><th>Xếp loại</th><th>ĐTB tích lũy</th><th>Xu hướng</th></tr>${body}</table></div>`
      : '<p class="mut">Chưa có dữ liệu. Nhập điểm ở tab Học phần.</p>'}</div>`;
}
