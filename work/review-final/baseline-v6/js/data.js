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
// CN-06: giờ học từng tiết theo cơ sở (mỗi tiết 50 phút, giờ nghỉ không đều nên ghi rõ từng tiết)
// periods[i] = [giờ bắt đầu, giờ kết thúc] của tiết i+1. half = tiết bắt đầu lẻ (3.5, 8.5) chỉ có ở Linh Trung.
const CAMPUS = {
  'Nguyễn Văn Cừ': {   // Đoàn khoa Sinh học – CNSH: 3 buổi, 15 tiết; nghỉ 10' sau tiết 3 và tiết 9
    periods: [['07:00','07:50'],['07:50','08:40'],['08:40','09:30'],['09:40','10:30'],['10:30','11:20'],['11:20','12:10'],
      ['12:50','13:40'],['13:40','14:30'],['14:30','15:20'],['15:30','16:20'],['16:20','17:10'],['17:10','18:00'],
      ['18:00','18:50'],['18:50','19:40'],['19:40','20:30']]
  },
  'Linh Trung': {      // Phòng Đào tạo: 10 tiết; chỉ công bố giờ BẮT ĐẦU → giờ kết thúc = bắt đầu + 50 phút
    periods: [['07:30','08:20'],['08:20','09:10'],['09:20','10:10'],['10:10','11:00'],['11:10','12:00'],
      ['12:30','13:20'],['13:20','14:10'],['14:20','15:10'],['15:10','16:00'],['16:10','17:00']],
    half: { 3.5: '09:45', 8.5: '14:45' }
  }
};
const DAYS = ['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'];
