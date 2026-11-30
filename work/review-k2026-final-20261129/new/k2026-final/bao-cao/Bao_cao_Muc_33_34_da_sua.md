# ĐỒ ÁN CUỐI KỲ: QUẢN LÝ TIẾN ĐỘ HỌC TẬP CÁ NHÂN K2026 – NHÓM 07

> Dòng tiêu đề đầu mỗi trang: **ĐỒ ÁN CUỐI KỲ: QUẢN LÝ TIẾN ĐỘ HỌC TẬP CÁ NHÂN K2026 – NHÓM 07**

ĐẠI HỌC QUỐC GIA TP.HCM
TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN

## BÁO CÁO BỘ MÃ NGUỒN VÀ HƯỚNG DẪN SỬ DỤNG

Nhóm 07 – Người thực hiện:
- 26120478 – Hàn Quốc Huy Vũ
- 26120472 – Nguyễn Quốc Việt
- 26120294 – Đỗ Thành Nhân
- 26120295 – Dương Hồng Nhân
- 26120059 – Trần Võ Tiến Đạt

---

## Mục lục

1. Cấu trúc bộ mã nguồn và công nghệ sử dụng
2. Hướng dẫn khởi chạy ứng dụng
3. Hướng dẫn sử dụng các chức năng
4. Cơ chế lưu trữ dữ liệu và sao lưu / khôi phục
5. Các lưu ý cần thiết khi sử dụng và nghiệm thu

> Số trang trong mục lục: cập nhật lại theo số trang thực tế sau khi dán (dùng chức năng Mục lục tự động của Word để không lệch).

---

## 1. Cấu trúc bộ mã nguồn và công nghệ sử dụng

Ứng dụng là một trang web đơn (Single Page Application), chạy hoàn toàn trên trình duyệt, không cần máy chủ và không cần Internet. Mã nguồn được chia thành nhiều file theo chức năng để dễ sửa đổi và vá lỗi.

**Công nghệ sử dụng**
- **HTML5:** khung trang tĩnh gồm thanh tiêu đề, 5 tab và cửa sổ bật lên (popup); JavaScript đổ nội dung vào các tab.
- **CSS3:** đặt trong file riêng `css/style.css`, dùng biến màu (CSS Variables) cho hai chế độ Sáng (Navy / Slate Gray) và Tối (Dark Slate), bố cục responsive cho máy tính và điện thoại.
- **JavaScript thuần (Vanilla JS):** toàn bộ dữ liệu, quy tắc tính điểm, dựng giao diện và xử lý sự kiện; không dùng thư viện ngoài.
- **Dữ liệu tích hợp:** danh mục học phần theo Chương trình đào tạo ngành **Trí tuệ nhân tạo**, khóa tuyển 2025 (Trường ĐH KHTN – ĐHQG-HCM), áp dụng cho K2026.
- **PWA (Progressive Web App):** `manifest.json`, `sw.js`, `js/pwa.js` cho phép cài ứng dụng lên màn hình chính và lưu sẵn để dùng khi mất mạng.

**Cấu trúc thư mục**

| File / thư mục | Chức năng |
|---|---|
| `index.html` | Khung giao diện: thanh tiêu đề, 5 tab, nút Giao diện / Xuất / Nhập / Đặt lại |
| `css/style.css` | Toàn bộ giao diện, chế độ sáng/tối, bố cục điện thoại |
| `js/data.js` | CN-01: 4 khối kiến thức (56 / 38 / 34 / 10 TC), học phần cố định theo học kỳ, điều kiện phụ, giờ tiết theo cơ sở |
| `js/catalog.js` | CN-01: danh mục học phần để thêm (tự chọn, tốt nghiệp, Phụ lục 1 – tự chọn tự do) |
| `js/grading.js` | CN-02 / CN-03 / CN-07: quy đổi điểm, GPA, tín chỉ tích lũy, mô phỏng điểm, gợi ý học cải thiện |
| `js/gpa.js` | CN-03 mở rộng: điểm trung bình và tín chỉ theo từng học kỳ |
| `js/storage.js` | CN-04 / CN-05: lưu localStorage, xuất / nhập file JSON, kiểm tra định dạng, lưu kịch bản mô phỏng |
| `js/views.js` | Dựng giao diện từng tab |
| `js/app.js` | Điều phối tab, xử lý sự kiện, tự động lưu |
| `js/pwa.js`, `sw.js`, `manifest.json` | Cài đặt như ứng dụng và lưu sẵn để dùng offline |
| `assets/` | Biểu tượng ứng dụng (192 px, 512 px) |

---

## 2. Hướng dẫn khởi chạy ứng dụng

| Bước | Thao tác thực hiện | Kết quả kỳ vọng |
|---|---|---|
| Bước 1 | Tải bộ mã nguồn và giải nén, giữ nguyên cấu trúc thư mục như ban đầu. | Có file `index.html`, `manifest.json`, `sw.js` và các thư mục `assets`, `css`, `js` đầy đủ. |
| Bước 2 | Nhấp đúp vào file `index.html`, hoặc kéo thả file vào trình duyệt (Chrome, Edge, Firefox, Safari). | Ứng dụng mở thành công, hiển thị tab **Tiến độ**. |
| Bước 3 | Tắt Wi-Fi / mạng LAN rồi dùng thử các chức năng. | Ứng dụng vẫn tính GPA và lưu dữ liệu bình thường (hoạt động 100% offline). |
| Bước 4 (tùy chọn) | Đưa thư mục lên một trang web `https` (ví dụ GitHub Pages) rồi mở bằng điện thoại; chọn "Thêm vào màn hình chính". | Ứng dụng được cài như một app trên điện thoại, mở được cả khi không có mạng. |

> Lưu ý: chức năng cài đặt như ứng dụng (Bước 4) chỉ hoạt động khi mở qua `https` hoặc `localhost`; khi mở trực tiếp file `index.html` thì vẫn dùng được đầy đủ các chức năng còn lại.

---

## 3. Hướng dẫn sử dụng các chức năng

Thanh tiêu đề có 5 tab. Trên điện thoại, các tab nằm ở thanh dưới đáy màn hình; các nút Giao diện / Xuất / Nhập / Đặt lại nằm trong nút **⋯**.

### 3.1. Tab Tiến độ (CN-03)
- **Tiến độ tổng thể:** phần trăm và số tín chỉ đã tích lũy trên 138 TC; thanh tiến độ chia theo 4 khối kiến thức.
- **Tín chỉ tích lũy** và **ĐTB tích lũy (GPA thang 4)**, kèm ĐTBTL hệ 10 và xếp loại.
- **Điều kiện phụ:** bấm vào nhãn GDTC, GDQP-AN, Ngoại ngữ để đánh dấu Đạt / Chưa đạt.
- **Tiến độ 4 khối kiến thức:** bấm **Xem môn ›** để mở tab Học phần đã lọc sẵn theo khối đó.
- **Cảnh báo tốt nghiệp:** cho biết còn thiếu tín chỉ, GPA, điều kiện phụ, khối tốt nghiệp hay có môn điểm F cần học lại.
- **ĐTB và tín chỉ theo học kỳ:** bảng điểm trung bình từng học kỳ, ĐTB tích lũy đến hết mỗi kỳ và xu hướng tăng / giảm.

### 3.2. Tab Học phần (CN-01, CN-02)
1. Dùng ô **tìm kiếm** (theo mã hoặc tên), bộ lọc **Học kỳ kiến nghị** (HK1–HK8) và **Khối kiến thức** để tìm môn.
2. Bấm vào ô **Trạng thái** để chọn: Chưa học / Đang học / Đã xong / Học lại.
3. Nhập **Điểm hệ 10** (0 – 10). Hệ thống tự quy đổi sang điểm chữ (A, B, C, D, F) và hệ 4, tự chuyển trạng thái sang "Đã xong", tính lại GPA và lưu ngay.
4. Nhập **Điểm mục tiêu** cho từng môn nếu muốn cải thiện. Môn có điểm mục tiêu cao hơn điểm thật hiện nhãn **Nên cải thiện**; môn có điểm dưới 5.0 hiện nhãn **Học lại**.
5. Bấm **+ Thêm học phần** ở cuối mỗi học kỳ để thêm môn tự chọn (Lý luận chính trị, KHXH, KHTN, tự chọn ngành, tự chọn tự do / Phụ lục 1, kiến thức tốt nghiệp). Bấm **Gỡ** để bỏ môn đã thêm.

**Bảng quy đổi điểm**

| Thang điểm 10 | Điểm chữ | Thang điểm 4 | Kết quả |
|---|---|---|---|
| 8.5 – 10.0 | A | 4.0 | Đạt |
| 7.0 – 8.4 | B | 3.0 | Đạt |
| 5.5 – 6.9 | C | 2.0 | Đạt |
| 4.0 – 5.4 | D | 1.0 | Đạt |
| 0.0 – 3.9 | F | 0.0 | Không đạt – phải học lại |

### 3.3. Tab Kế hoạch học kỳ (CN-06)
- **Kế hoạch tín chỉ theo học kỳ:** xem tổng tín chỉ đã xếp mỗi học kỳ; chuyển môn sang học kỳ khác bằng ô chọn học kỳ, bỏ môn khỏi kế hoạch hoặc bấm **+ Thêm môn**.
- **Lịch học (từ kết quả đăng ký trên Portal):** chọn học phần, thứ, cơ sở (Nguyễn Văn Cừ / Linh Trung), tiết bắt đầu và số tiết rồi bấm **Thêm**. Ứng dụng tự tính giờ bắt đầu – kết thúc theo giờ tiết của từng cơ sở và xếp thành thời khóa biểu theo thứ.

> [Nhóm điền thêm 1 dòng nếu giữ phần cảnh báo thứ tự học / tải tín chỉ: ghi rõ đây là số liệu tham khảo, không phải quy định của CTĐT.]

### 3.4. Tab Mô phỏng điểm (CN-07)
Mọi thay đổi trong tab này **chỉ là giả định, không ghi đè điểm thật**.
1. **Bảng mô phỏng điểm:** nhập điểm dự kiến (ô số hoặc thanh trượt) cho các môn chưa có điểm đạt; có thể lọc theo học kỳ. Kết quả cập nhật ngay.
2. **Kết quả mô phỏng:** ĐTBTL dự báo và xếp loại tương ứng, GPA học kỳ đang chọn.
3. **Tính ngược mục tiêu ĐTBTL:** nhập mục tiêu hệ 10 (Trung bình 5.0 / Khá 7.0 / Giỏi 8.0 / Xuất sắc 9.0) để biết điểm trung bình tối thiểu cần đạt trên số tín chỉ còn lại, hoặc thông báo "Không khả thi". Công thức:
   - Dự báo: ĐTBTL' = (S + Σ a'·n') / (N + Σ n')
   - Mục tiêu: x = (T × (N + R) − S) / R; x > 10 → "Không khả thi"; x < 5 → hiển thị 5.0
   - Trong đó S = Σ(điểm × TC) hiện có, N = số TC đã tính ĐTBTL, R = số TC còn thiếu để đủ 138, T = ngưỡng hạng.
4. **Gợi ý học cải thiện:** liệt kê các môn có điểm mục tiêu (nhập ở tab Học phần) cao hơn điểm thật, kèm mức ĐTBTL và GPA tăng thêm nếu đạt mục tiêu.
5. **Kịch bản:** đặt tên và bấm lưu để giữ một bộ điểm giả định; chọn lại, cập nhật hoặc xóa kịch bản khi cần.
6. **Xuất thẻ tóm tắt:** tạo thẻ kết quả mô phỏng và tải về dạng ảnh PNG.
7. Bấm **Đặt lại mô phỏng** để xóa toàn bộ điểm giả định.

### 3.5. Tab Dữ liệu & Cấu hình (CN-04, CN-05)
- **Đổi giao diện:** chuyển giữa chế độ Sáng và Tối.
- **Xuất dữ liệu:** tải file `student_k2026.json` về máy.
- **Nhập dữ liệu:** chọn file `.json` để khôi phục.
- **Đặt lại dữ liệu:** xóa toàn bộ dữ liệu, đưa ứng dụng về trạng thái ban đầu.

---

## 4. Cơ chế lưu trữ dữ liệu và sao lưu / khôi phục

- **Lưu tự động cục bộ (localStorage):** mọi thay đổi (trạng thái môn, điểm hệ 10, điểm mục tiêu, điều kiện phụ, học phần đã thêm, kế hoạch học kỳ, lịch học, kịch bản mô phỏng, chế độ giao diện) được lưu ngay vào bộ nhớ trình duyệt.
- **Bảo vệ dữ liệu khi thoát:** dùng sự kiện `beforeunload` và `visibilitychange` để lưu ngay cả khi người dùng tắt tab đột ngột, chuyển ứng dụng hoặc tải lại trang.
- **Tự khôi phục khi mở lại:** khi khởi động, ứng dụng đọc dữ liệu đã lưu và hiển thị lại đầy đủ.
- **Xuất dữ liệu (Export JSON):** bấm **Xuất JSON** để tải file `student_k2026.json` chứa toàn bộ dữ liệu, dùng để sao lưu.
- **Nhập dữ liệu (Import JSON):** bấm **Nhập JSON** và chọn file `.json` để khôi phục trên máy hoặc trình duyệt khác.
  - File phải được xuất từ ứng dụng này (phiên bản K2026); file sai định dạng sẽ bị từ chối và dữ liệu hiện tại được giữ nguyên.
  - Nhập file thành công sẽ **ghi đè** toàn bộ dữ liệu hiện tại.
- **Đặt lại (Reset):** xóa toàn bộ dữ liệu và **không thể hoàn tác**; nên xuất file sao lưu trước.

---

## 5. Các lưu ý cần thiết khi sử dụng và nghiệm thu

| Hạng mục | Chi tiết hướng dẫn và giải pháp |
|---|---|
| Phạm vi lưu trữ | Dữ liệu localStorage lưu riêng trên từng trình duyệt và từng thiết bị (máy tính, điện thoại). Khi đổi trình duyệt hoặc thiết bị, dùng Xuất / Nhập JSON để chuyển dữ liệu. |
| Nguy cơ mất dữ liệu | Dùng chế độ ẩn danh hoặc xóa dữ liệu duyệt web sẽ làm mất toàn bộ điểm. Nên xuất file JSON sao lưu định kỳ. |
| Điều kiện phụ | Giáo dục thể chất (4 TC), GDQP-AN (4 TC) và Ngoại ngữ (Anh văn 1–4, 12 TC) được xét Đạt / Chưa đạt, **không tính vào GPA** và **không nằm trong 138 TC chuyên môn**. Trong ứng dụng, ba mục này được đánh dấu ở thẻ Điều kiện phụ (tab Tiến độ). |
| Cách tính GPA | GPA = Σ(Số TC × Điểm hệ 4) / Tổng TC các môn đạt có điểm. Môn điểm F (dưới 4.0) không tính vào GPA và tín chỉ tích lũy cho đến khi học lại đạt. Điểm hệ 10 được làm tròn 1 chữ số thập phân trước khi quy đổi. |
| Tín chỉ tích lũy | Mỗi khối chỉ tính tối đa đúng số tín chỉ quy định (56 / 38 / 34 / 10), nên tổng không vượt 138 TC dù học dư môn tự chọn. |
| Mô phỏng điểm | Điểm giả định chỉ dùng để dự báo, không thay đổi điểm thật. Kịch bản chỉ được lưu khi người dùng bấm lưu. |
| Cài đặt như ứng dụng | Chỉ hoạt động khi mở qua `https` hoặc `localhost`. Sau khi cập nhật mã nguồn, cần tăng số phiên bản `CACHE_NAME` trong `sw.js` để máy đã cài tải bản mới. |
| Điều kiện tốt nghiệp | Tích lũy đủ 138 TC thuộc 4 khối kiến thức, GPA ≥ 2.00 và đạt đủ 3 điều kiện phụ (theo CTĐT và Quy chế đào tạo 1175/QĐ-KHTN). |
