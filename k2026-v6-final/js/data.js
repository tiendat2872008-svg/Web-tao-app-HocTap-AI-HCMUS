// CN-01: Danh mục học phần K2026 theo CTĐT TTNT khóa tuyển 2025.
const TOTAL_TC = 138, AVG_MIN = 5.0, VERSION = 'K2026';   // AVG_MIN: ĐTB hệ 10 tối thiểu (loại đạt, Điều 15)
const CTDT_TTNT_2025 = Object.freeze({
  title: 'CTĐT TTNT khóa tuyển 2025 — Mục 8: Dự kiến kế hoạch giảng dạy',
  url: 'https://hcmus.edu.vn/wp-content/uploads/2026/04/CTDT-TTNT-2025.pdf',
  note: 'Học kỳ trong ứng dụng là lộ trình dự kiến; lịch mở lớp và điều kiện đăng ký thực tế phải tra cứu trên Portal.'
});
const BLOCKS = {
  dc: { name: 'Giáo dục đại cương', tc: 56 }, cs: { name: 'Cơ sở ngành', tc: 38 },
  cn: { name: 'Chuyên ngành', tc: 34 },       tn: { name: 'Tốt nghiệp', tc: 10 }
};
// Học phần CỐ ĐỊNH trong từng học kỳ (đối chiếu CTĐT TTNT khóa tuyển 2025, Mục 8: mã, TC, loại, số tiết).
// Học phần tự chọn khác thêm bằng nút "Thêm học phần" (danh mục trong catalog.js).
// [mã, tên, TC, loại (BB/TC), học kỳ, khối, tiết LT, tiết TH, tiết BT]
const COURSES = [
  // Học kỳ 1 (Năm 1)
  ['MTH00021','Vi tích phân 1',4,'BB',1,'dc',45,30,0],
  ['MTH00045','Toán rời rạc',4,'BB',1,'dc',45,30,0],
  ['CSC00009','Giới thiệu ngành Trí tuệ nhân tạo',4,'BB',1,'dc',45,30,0],
  ['CSC10013','Cơ sở lập trình cho trí tuệ nhân tạo',4,'BB',1,'cs',45,30,0],
  // Học kỳ 2 (Năm 1)
  ['MTH00022','Vi tích phân 2',4,'BB',2,'dc',45,30,0],
  ['MTH00035','Đại số tuyến tính',4,'BB',2,'dc',45,30,0],
  ['CSC10004','Cấu trúc dữ liệu và giải thuật',4,'BB',2,'cs',45,30,0],
  // Học kỳ 3 (Năm 2)
  ['MTH00044','Xác suất thống kê',4,'BB',3,'dc',45,30,0],
  ['MTH00050','Toán học tổ hợp',4,'BB',3,'dc',45,30,0],
  ['CSC10003','Phương pháp lập trình hướng đối tượng',4,'BB',3,'cs',45,30,0],
  ['CSC10008','Mạng máy tính',4,'BB',3,'cs',45,30,0],
  // Học kỳ 4 (Năm 2)
  ['CSC10015','Tư duy tính toán cho trí tuệ nhân tạo',4,'BB',4,'cs',45,30,0],
  ['CSC10006','Cơ sở dữ liệu',4,'BB',4,'cs',45,30,0],
  ['CSC10009','Hệ thống máy tính',2,'BB',4,'cs',30,0,0],
  // Học kỳ 5 (Năm 3)
  ['CSC10007','Hệ điều hành',4,'BB',5,'cs',45,30,0],
  ['CSC14003','Cơ sở trí tuệ nhân tạo',4,'BB',5,'cs',45,30,0],
  ['CSC14004','Khai thác dữ liệu và ứng dụng',4,'TC',5,'cn',45,30,0],
  ['CSC15006','Nhập môn xử lý ngôn ngữ tự nhiên',4,'TC',5,'cn',45,30,0],
  // Học kỳ 6 (Năm 3)
  ['CSC10011','Công nghệ phần mềm cho hệ thống trí tuệ nhân tạo',4,'BB',6,'cs',45,30,0],
  ['CSC14005','Nhập môn học máy',4,'TC',6,'cn',45,30,0],
  ['CSC16004','Thị giác máy tính',4,'TC',6,'cn',45,30,0],
  // Học kỳ 7 (Năm 4)
  ['CSC18001','Nhập môn học sâu',4,'TC',7,'cn',45,30,0],
  ['CSC18002','Nhập môn Trí tuệ nhân tạo tạo sinh',4,'TC',7,'cn',45,30,0],
  // Học kỳ 8 (Năm 4)
  ['CSC15009','Xử lý tín hiệu số',4,'TC',8,'cn',45,30,0]
].map(([id,name,tc,type,sem,block,lt,th,bt]) => ({id,name,tc,type,sem,block,lt,th,bt}));
// Mã học phần cũ (dữ liệu mẫu) → mã đúng theo CTĐT; dùng để chuyển điểm đã nhập sang mã mới
const ID_ALIAS = { MTH00025: 'MTH00050', KLTN: 'CSC10251' };
// Điều kiện phụ – xét Đạt / Chưa đạt, KHÔNG tính vào ĐTB; TC GDTC + GDQP-AN cộng riêng vào tiến độ tổng (138 + 8).
// [khóa, tên, số TC chứng chỉ (0 = không có TC)]
const EXTRAS = [['gdtc1','Thể dục 1',2],['gdtc2','Thể dục 2',2],['gdqp','Giáo dục quốc phòng – an ninh',4],['ngoai','Chuẩn Ngoại ngữ đầu ra',0]];
const EXTRA_TC = EXTRAS.reduce((n, e) => n + e[2], 0);   // 8 TC chứng chỉ GDTC + GDQP-AN
// Học phần điều kiện (thêm ở nhóm "Ngoại ngữ – Giáo dục thể chất"): đạt Thể dục 1/2 → điều kiện phụ tương ứng đạt
const COND_BLOCK = 'dk';
const EXTRA_COURSE = { gdtc1: 'BAA00021', gdtc2: 'BAA00022' };
// CN-06: giờ học từng tiết theo cơ sở (mỗi tiết 50 phút, giờ nghỉ không đều nên ghi rõ từng tiết)
// periods[i] = [giờ bắt đầu, giờ kết thúc] của tiết i+1. Ngành TTNT chỉ học ở cơ sở Nguyễn Văn Cừ.
const CAMPUS = {
  'Nguyễn Văn Cừ': {   // Đoàn khoa Sinh học – CNSH: 3 buổi, 15 tiết; nghỉ 10' sau tiết 3 và tiết 9
    periods: [['07:00','07:50'],['07:50','08:40'],['08:40','09:30'],['09:40','10:30'],['10:30','11:20'],['11:20','12:10'],
      ['12:50','13:40'],['13:40','14:30'],['14:30','15:20'],['15:30','16:20'],['16:20','17:10'],['17:10','18:00'],
      ['18:00','18:50'],['18:50','19:40'],['19:40','20:30']]
  }
};
const DAYS = ['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'];

// Chuẩn ngoại ngữ đầu ra tiếng Anh: các loại chứng chỉ và mức tối thiểu.
// fields: các ô cần nhập; need = mức tối thiểu của ô đó. opts (nếu có) = danh sách chọn [giá trị, nhãn].
// years: số năm chứng chỉ còn giá trị tính từ ngày cấp (không ghi = không có hạn). total (nếu có): tổng các ô cũng phải đạt mức này.
const LANG_RULES = {
  // Bảng 1.5 – Chuẩn ngoại ngữ đầu ra để tốt nghiệp (theo Cẩm nang sinh viên), tương đương bậc 3/6 — ĐANG DÙNG
  bac3: {
    label: 'Tiếng Anh, tương đương bậc 3/6 (Cẩm nang sinh viên)',
    certs: {
      ielts:    { name: 'IELTS', years: 2, by: 'Điểm Overall',
                  fields: [{ k: 'score', label: 'Điểm IELTS (Overall)', min: 0, max: 9, step: 0.5, need: 4.5 }] },
      toeflibt: { name: 'TOEFL (iBT)', years: 2, by: 'ETS cấp',
                  fields: [{ k: 'score', label: 'Điểm TOEFL iBT', min: 0, max: 120, step: 1, need: 45 }] },
      toeflitp: { name: 'TOEFL (ITP)', years: 2, by: 'ETS cấp',
                  fields: [{ k: 'score', label: 'Điểm TOEFL ITP', min: 310, max: 677, step: 1, need: 450 }] },
      toeic:    { name: 'TOEIC', years: 2, by: 'ETS cấp · cần đủ cả 2 phần',
                  fields: [{ k: 'lr', label: 'Nghe – Đọc', min: 0, max: 990, step: 5, need: 450 },
                           { k: 'sw', label: 'Nói – Viết', min: 0, max: 400, step: 1, need: 181 }] },
      bulats:   { name: 'BULATS', years: 2, by: 'Cambridge Assessment cấp',
                  fields: [{ k: 'score', label: 'Điểm BULATS', min: 0, max: 100, step: 1, need: 40 }] },
      toeflcbt: { name: 'TOEFL (CBT)', years: 2, by: 'ETS cấp',
                  fields: [{ k: 'score', label: 'Điểm TOEFL CBT', min: 0, max: 300, step: 1, need: 133 }] },
      becpre:   { name: 'BEC Preliminary', by: 'Cambridge Assessment cấp',
                  fields: [{ k: 'has', label: 'Chứng chỉ', opts: [[0, 'Chưa có'], [1, 'Đã có chứng chỉ']], need: 1 }] },
      pet:      { name: 'PET (B1 Preliminary)', by: 'Cambridge cấp', note: 'Đạt mức B1 Preliminary hoặc từ 140 điểm (Cambridge English Scale).',
                  fields: [{ k: 'score', label: 'Điểm Cambridge English Scale', min: 80, max: 230, step: 1, need: 140 }] },
      vn6:      { name: 'Khung năng lực ngoại ngữ 6 bậc', by: 'Đơn vị được Bộ GD&ĐT công nhận cấp',
                  fields: [{ k: 'level', label: 'Bậc đạt được', opts: [[1, 'Bậc 1'], [2, 'Bậc 2'], [3, 'Bậc 3'], [4, 'Bậc 4'], [5, 'Bậc 5'], [6, 'Bậc 6']], need: 3 }] }
    }
  },
  // Quy định mới hơn: chứng chỉ được Trường ĐH KHTN công nhận tương đương bậc 4/6 — CHƯA DÙNG (đổi LANG_RULE để áp dụng)
  bac4: {
    label: 'Tiếng Anh, tương đương bậc 4/6',
    certs: {
      ielts:  { name: 'IELTS', years: 2, by: 'British Council hoặc IDP Australia cấp',
                fields: [{ k: 'score', label: 'Điểm IELTS (Overall)', min: 0, max: 9, step: 0.5, need: 5.0 }] },
      toefl:  { name: 'TOEFL iBT', years: 2, by: 'ETS cấp',
                fields: [{ k: 'score', label: 'Điểm TOEFL iBT', min: 0, max: 120, step: 1, need: 61 }] },
      toeic:  { name: 'TOEIC 4 kỹ năng', years: 2, by: 'ETS cấp', total: 840,
                fields: [{ k: 'lr', label: 'Nghe – Đọc', min: 0, max: 990, step: 5, need: 600 },
                         { k: 'sw', label: 'Nói – Viết', min: 0, max: 400, step: 10, need: 240 }] },
      fce:    { name: 'FCE (B2 First)', by: 'Cambridge cấp', note: 'Đạt mức B2 First trở lên hoặc từ 160 điểm (Cambridge English Scale).',
                fields: [{ k: 'score', label: 'Điểm Cambridge English Scale', min: 80, max: 230, step: 1, need: 160 }] },
      bec:    { name: 'BEC Business Vantage', by: 'Cambridge Assessment cấp',
                fields: [{ k: 'level', label: 'Cấp độ đạt được', opts: [[1, 'Dưới B2'], [2, 'B2'], [3, 'C1 trở lên']], need: 2 }] },
      bulats: { name: 'BULATS', years: 2, by: 'Cambridge Assessment cấp',
                fields: [{ k: 'score', label: 'Điểm BULATS', min: 0, max: 100, step: 1, need: 60 }] },
      vn6:    { name: 'Chứng chỉ Khung 6 bậc Việt Nam', by: 'Đơn vị được Bộ GD&ĐT công nhận cấp',
                fields: [{ k: 'level', label: 'Bậc đạt được', opts: [[1, 'Bậc 1'], [2, 'Bậc 2'], [3, 'Bậc 3'], [4, 'Bậc 4'], [5, 'Bậc 5'], [6, 'Bậc 6']], need: 4 }] },
      degree: { name: 'Văn bằng ĐH ngôn ngữ Anh', by: 'Được ĐHQG-HCM công nhận',
                fields: [{ k: 'has', label: 'Văn bằng tốt nghiệp', opts: [[0, 'Chưa có'], [1, 'Đã có văn bằng']], need: 1 }] }
    }
  }
};
const LANG_RULE = 'bac3';   // quy định đang áp dụng
const LANG_CERTS = LANG_RULES[LANG_RULE].certs, LANG_LABEL = LANG_RULES[LANG_RULE].label;
