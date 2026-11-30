# Ứng dụng Quản lý Tiến độ Học tập Cá nhân K2026 (Ngành Trí tuệ Nhân tạo – HCMUS)

> **Kho mã nguồn chính thức:** [Web-tao-app-HocTap-AI-HCMUS (Nhánh main)](https://github.com/tiendat2872008-svg/Web-tao-app-HocTap-AI-HCMUS/tree/main)  
> **Căn cứ quy chế học vụ:** Quy chế đào tạo trình độ đại học ban hành kèm theo Quyết định số **1175/QĐ-KHTN** ngày 24/9/2021 của Hiệu trưởng Trường Đại học Khoa học Tự nhiên – ĐHQG-HCM.

---

## Mục lục

1. [Giới thiệu tổng quan](#1-giới-thiệu-tổng-quan)
2. [Tính năng nổi bật](#2-tính-năng-nổi-bật)
3. [Kiến trúc công nghệ và Cấu trúc mã nguồn](#3-kiến-trúc-công-nghệ-và-cấu-trúc-mã-nguồn)
4. [Hướng dẫn tải mã nguồn, khởi chạy và cài đặt](#4-hướng-dẫn-tải-mã-nguồn-khởi-chạy-và-cài-đặt)
5. [Hướng dẫn sử dụng chi tiết các phân hệ](#5-hướng-dẫn-sử-dụng-chi-tiết-các-phân-hệ)
   - [5.1. Tab Tiến độ (CN-03)](#51-tab-tiến-độ-cn-03)
   - [5.2. Tab Học phần (CN-01, CN-02)](#52-tab-học-phần-cn-01-cn-02)
   - [5.3. Tab Kế hoạch học kỳ (CN-06)](#53-tab-kế-hoạch-học-kỳ-cn-06)
   - [5.4. Tab Mô phỏng điểm (CN-07)](#54-tab-mô-phỏng-điểm-cn-07)
   - [5.5. Tab Dữ liệu & Cấu hình (CN-04, CN-05)](#55-tab-dữ-liệu--cấu-hình-cn-04-cn-05)
6. [Tổng hợp quy tắc nghiệp vụ theo QĐ 1175/QĐ-KHTN](#6-tổng-hợp-quy-tắc-nghiệp-vụ-theo-qđ-1175qđ-khtn)
7. [Giải đáp tình huống thường gặp (FAQ) và Kiểm thử nhanh](#7-giải-đáp-tình-huống-thường-gặp-faq-và-kiểm-thử-nhanh)

---

## 1. Giới thiệu tổng quan

Trong suốt 4 năm đại học theo học chế tín chỉ, sinh viên thường gặp nhiều khó khăn khi tự theo dõi tiến độ tích lũy của hàng chục học phần thuộc nhiều khối kiến thức khác nhau, tính toán điểm trung bình tích lũy (ĐTBTL) sau các lần học lại hoặc học cải thiện, cũng như ước lượng điểm số cần đạt ở các học kỳ tiếp theo để chạm ngưỡng xếp loại tốt nghiệp mong muốn. Các bảng tính thủ công dễ phát sinh sai sót công thức, thiếu tính trực quan và không gắn kết chặt chẽ với cấu trúc chương trình đào tạo đặc thù của từng ngành.

**Ứng dụng Quản lý Tiến độ Học tập Cá nhân K2026** được nhóm sinh viên Khóa 2026 (Nhóm 07 – Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM) xây dựng nhằm giải quyết triệt để bài toán trên. Hệ thống được thiết kế chuyên biệt dựa trên khung **Chương trình Đào tạo ngành Trí tuệ Nhân tạo (mã ngành 7480107, khóa tuyển 2025 áp dụng cho K2026)** và **Quy chế đào tạo trình độ đại học (QĐ 1175/QĐ-KHTN)**, số hóa toàn bộ lộ trình **138 tín chỉ chuyên môn** cùng các điều kiện chứng chỉ bắt buộc theo quy định hiện hành của nhà trường.

Sản phẩm tuân thủ ba nguyên tắc cốt lõi:
- **Không phụ thuộc máy chủ (Zero-Server):** Toàn bộ logic nghiệp vụ, quy đổi điểm và lưu trữ vận hành trực tiếp trên trình duyệt của người dùng.
- **Hoạt động ngoại tuyến 100% (Offline-First):** Sinh viên có thể tra cứu lộ trình, nhập điểm, xếp lịch học và mô phỏng ĐTBTL ngay cả khi ngắt kết nối Internet.
- **Bảo mật quyền riêng tư tuyệt đối (Privacy-First):** Dữ liệu điểm số cá nhân chỉ lưu cục bộ trên thiết bị của sinh viên, không gửi lên bất kỳ máy chủ trung gian nào.

---

## 2. Tính năng nổi bật

- **Tích hợp sẵn dữ liệu chuẩn hóa CTĐT Trí tuệ Nhân tạo:** Phân tách rành mạch 4 khối kiến thức (**Giáo dục đại cương 56 TC**, **Cơ sở ngành 38 TC**, **Chuyên ngành 34 TC**, **Tốt nghiệp 10 TC**) và nhóm điều kiện phụ (*Giáo dục thể chất*, *GDQP-AN*, *Ngoại ngữ*, *Tin học cơ sở*).
- **Tự động quy đổi thang điểm theo QĐ 1175/QĐ-KHTN:** Hỗ trợ nhập điểm hệ 10 (làm tròn 1 chữ số thập phân), tự động xác định trạng thái đạt từ **$5,0$ trở lên**, đồng thời quy đổi tham khảo sang thang điểm chữ (`A+`, `A`, `B+`, `B`, `C`, `D+`, `D`, `F`) và thang điểm 4 (`4,0` đến `0,0`) đúng chuẩn quy chế của Trường ĐH KHTN.
- **Lập kế hoạch học kỳ & Xếp thời khóa biểu Portal:** Hỗ trợ phân bổ môn học qua 8 đến 12 học kỳ, tự động quy đổi tiết học sang khung giờ thực tế tại hai cơ sở (**227 Nguyễn Văn Cừ** và **Linh Trung**), đồng thời phát hiện xung đột trùng tiết.
- **Mô phỏng điểm giả định ("What-If") và Tính ngược mục tiêu:** Cho phép thử nghiệm các kịch bản điểm số trong tương lai mà không làm ảnh hưởng đến bảng điểm thật, tính toán điểm trung bình tối thiểu cần đạt trên số tín chỉ còn lại và xuất thẻ tóm tắt dạng ảnh `.png`.
- **Hỗ trợ cài đặt như ứng dụng độc lập (PWA) & Giao diện Responsive:** Tương thích mượt mà trên cả máy tính lẫn điện thoại, hỗ trợ hai giao diện Sáng (*Navy / Slate Gray*) và Tối (*Dark Slate*).

---

## 3. Kiến trúc công nghệ và Cấu trúc mã nguồn

Ứng dụng được phát triển theo mô hình **Single Page Application (SPA)** sử dụng thuần **HTML5**, **CSS3 (CSS Variables)** và **JavaScript (Vanilla JS)** không dùng thư viện bên thứ ba nhằm tối ưu tốc độ tải và khả năng đóng gói ngoại tuyến.

```text
Web-tao-app-HocTap-AI-HCMUS/
├── index.html          # Khung giao diện chính (5 tab chức năng, popup và thanh công cụ nhanh)
├── manifest.json       # Cấu hình nhận diện Progressive Web App (PWA)
├── sw.js               # Service Worker quản lý cache giúp chạy ngoại tuyến 100%
├── css/
│   └── style.css       # Hệ thống giao diện, biến màu Sáng/Tối và Responsive
├── js/
│   ├── data.js         # CN-01: Dữ liệu 4 khối kiến thức (56/38/34/10 TC), lịch trình chuẩn & giờ tiết
│   ├── catalog.js      # CN-01: Kho danh mục học phần mở rộng (tự chọn, tốt nghiệp, môn học trước)
│   ├── grading.js      # CN-02/03/06/07: Quy đổi điểm, tính ĐTBTL, đếm tín chỉ, tìm kiếm & mô phỏng
│   ├── gpa.js          # CN-03: Tính ĐTB và tín chỉ đạt riêng biệt theo từng học kỳ
│   ├── storage.js      # CN-04/05: Lưu trữ localStorage, xuất/nhập JSON, kiểm định & chuẩn hóa dữ liệu
│   ├── views.js        # Kết xuất (render) động giao diện chi tiết của từng tab
│   ├── app.js          # Điều phối chuyển tab, sự kiện người dùng và tự động lưu
│   └── pwa.js          # Đăng ký Service Worker và xử lý cài đặt ứng dụng
└── assets/             # Bộ biểu tượng ứng dụng (192x192 px và 512x512 px)
```

---

## 4. Hướng dẫn tải mã nguồn, khởi chạy và cài đặt

Người dùng có thể khởi chạy ứng dụng từ kho mã nguồn GitHub theo 1 trong 3 phương thức dưới đây:

### Cách 1: Tải trực tiếp file nén (ZIP) và chạy cục bộ (Khuyên dùng)

1. Truy cập kho mã nguồn: [https://github.com/tiendat2872008-svg/Web-tao-app-HocTap-AI-HCMUS/tree/main](https://github.com/tiendat2872008-svg/Web-tao-app-HocTap-AI-HCMUS/tree/main).
2. Nhấn nút màu xanh lá **`<> Code`** ở góc trên bên phải danh sách tệp $\rightarrow$ chọn **`Download ZIP`**.
3. Giải nén tệp `Web-tao-app-HocTap-AI-HCMUS-main.zip` vào một thư mục cố định trên máy tính (giữ nguyên cấu trúc các thư mục con `assets`, `css`, `js` ngang hàng với `index.html`).
4. Nhấp đúp chuột vào tệp **`index.html`** hoặc mở bằng trình duyệt bất kỳ (Chrome, Edge, Firefox, Safari). Ứng dụng sẽ khởi chạy ngay lập tức ở **Tab Tiến độ**.

### Cách 2: Nhân bản qua Git và chạy trên máy chủ cục bộ

```bash
# 1. Clone repository về máy
git clone https://github.com/tiendat2872008-svg/Web-tao-app-HocTap-AI-HCMUS.git
cd Web-tao-app-HocTap-AI-HCMUS

# 2. Chạy máy chủ HTTP cục bộ (ví dụ bằng Python)
python -m http.server 8000
```
Sau đó mở trình duyệt và truy cập `http://localhost:8000` (hoặc dùng tiện ích **Live Server** trong Visual Studio Code).

### Cách 3: Triển khai trên GitHub Pages và Cài đặt lên điện thoại (PWA)

Tính năng cài đặt ứng dụng lên màn hình chính điện thoại yêu cầu trang web được phục vụ qua **HTTPS**:

1. Trong repository GitHub, vào **`Settings`** $\rightarrow$ chọn **`Pages`** ở thanh menu bên trái.
2. Tại mục **Build and deployment**, chọn Source là **`Deploy from a branch`**, chọn nhánh **`main`** và thư mục **`/ (root)`** $\rightarrow$ nhấn **`Save`**.
3. Truy cập đường dẫn `https://<tên-tài-khoản>.github.io/Web-tao-app-HocTap-AI-HCMUS/` bằng trình duyệt điện thoại:
   - **Trên iOS (Safari):** Nhấn biểu tượng **Chia sẻ (Share)** $\rightarrow$ chọn **`Thêm vào MH chính` (Add to Home Screen)** $\rightarrow$ nhấn **`Thêm`**.
   - **Trên Android (Chrome):** Nhấn biểu tượng **ba chấm (`⋮`)** $\rightarrow$ chọn **`Cài đặt ứng dụng` (Install app)** hoặc **`Thêm vào Màn hình chính`**.

---

## 5. Hướng dẫn sử dụng chi tiết các phân hệ

Giao diện chính gồm **5 tab chức năng** nằm trên thanh tiêu đề (máy tính) hoặc thanh điều hướng cố định dưới đáy màn hình (điện thoại, kèm nút **`⋯`** chứa các tác vụ *Giao diện*, *Xuất*, *Nhập* và *Đặt lại*).

### 5.1. Tab Tiến độ (CN-03)

Màn hình tổng quan cung cấp trạng thái học tập toàn khóa của sinh viên:
- **Tiến độ tổng thể & 4 Khối kiến thức:** Hiển thị tỷ lệ phần trăm và tổng số tín chỉ chuyên môn đã tích lũy (các học phần đạt từ **$5,0$ trở lên**) trên chuẩn **138 tín chỉ**. Nhấn **`Xem môn ›`** tại bất kỳ khối nào để chuyển nhanh sang **Tab Học phần** và lọc tự động các môn thuộc khối đó.
- **Tín chỉ tích lũy & ĐTB tích lũy (ĐTBTL):** Hiển thị **ĐTB tích lũy thang điểm 10** (căn cứ chính thức xét tốt nghiệp), kèm giá trị quy đổi tham khảo sang **thang điểm 4** và **Xếp loại học lực** hiện tại (*Xuất sắc, Giỏi, Khá, Trung bình, Yếu, Kém*).
- **Quản lý Điều kiện phụ (Chứng chỉ & Ngoại ngữ):** Gồm **Thể dục 1 (2 TC)**, **Thể dục 2 (2 TC)**, **GDQP-AN (4 TC)** và **Ngoại ngữ**. Nhấn trực tiếp vào từng thẻ để chuyển trạng thái **`Đạt` / `Chưa đạt`**. Chỉ số `Chứng chỉ GDTC + GDQP-AN: x / 8 TC` được theo dõi độc lập và không cộng vào 138 TC chuyên môn hay ĐTBTL.
- **Cảnh báo tốt nghiệp & Thống kê từng học kỳ:** Tự động liệt kê các điều kiện còn thiếu (số tín chỉ thiếu theo khối, môn dưới $5,0$ cần học lại/thay thế, chứng chỉ phụ) và bảng theo dõi ĐTB từng học kỳ kèm biểu tượng xu hướng tăng/giảm.

### 5.2. Tab Học phần (CN-01, CN-02)

1. **Tìm kiếm và Lọc dữ liệu:** Ô tìm kiếm hỗ trợ **tiếng Việt không dấu** theo cả mã học phần lẫn tên môn (ví dụ: gõ `"vi tich phan"` để tìm *Vi tích phân 1*), kết hợp bộ lọc theo **Học kỳ** (`HK1`–`HK8+`) và **Khối kiến thức**.
2. **Cập nhật trạng thái và Nhập điểm hệ 10 theo Quyết định 1175/QĐ-KHTN:**
   - Nhập trực tiếp **Điểm hệ 10** (từ `0,0` đến `10,0`). Hệ thống tự động làm tròn tới **1 chữ số thập phân**, xác định trạng thái đạt khi điểm $\ge 5,0$ và quy đổi tham khảo sang **Điểm 4** và **Điểm chữ** theo đúng Khoản 1 Điều 11 QĐ 1175/QĐ-KHTN:

| Thang điểm 10 | Điểm 4 | Điểm chữ | Trạng thái kết quả học phần |
| :---: | :---: | :---: | :--- |
| **9,0 đến 10,0** | **4,0** | **A+** | Đạt (Tích lũy tín chỉ) |
| **8,0 đến cận 9,0** | **3,5** | **A** | Đạt (Tích lũy tín chỉ) |
| **7,0 đến cận 8,0** | **3,0** | **B+** | Đạt (Tích lũy tín chỉ) |
| **6,0 đến cận 7,0** | **2,5** | **B** | Đạt (Tích lũy tín chỉ) |
| **5,0 đến cận 6,0** | **2,0** | **C** | Đạt (Tích lũy tín chỉ) |
| **4,0 đến cận 5,0** | **1,5** | **D+** | Không đạt ($< 5,0$) – Phải học lại / thay thế |
| **3,0 đến cận 4,0** | **1,0** | **D** | Không đạt ($< 5,0$) – Phải học lại / thay thế |
| **$< 3,0$** | **0,0** | **F** | Không đạt ($< 5,0$) – Phải học lại / thay thế |

   > *Lưu ý theo Khoản 2 & Khoản 4 Điều 11 QĐ 1175/QĐ-KHTN:* Thang điểm 4 và thang điểm chữ chỉ mang tính tham khảo, chuyển đổi khi cần thiết, không dùng để ghi và phân loại đánh giá chính thức; học phần phải đạt từ **$5,0$ trở lên** mới được tính vào số tín chỉ tích lũy.

3. **Nghiệp vụ Học lại và Học cải thiện điểm (Điều 14 QĐ 1175/QĐ-KHTN):**
   - Chọn **`Học lại`** đối với học phần không đạt (điểm hệ 10 $< 5,0$) hoặc **`Học cải thiện`** đối với học phần đã đạt ($\ge 5,0$) nhưng muốn nâng điểm.
   - Hệ thống yêu cầu chọn học kỳ dự kiến học lại/cải thiện, chuyển môn sang học kỳ đó và bảo lưu lịch sử điểm lần trước ngay dưới tên môn (ví dụ: *"Lần trước HK1: 4.5"*). Theo quy chế, điểm lần học cuối là điểm chính thức của học phần.
4. **Điểm mục tiêu & Mở rộng học phần:** Thiết lập điểm mục tiêu để gắn nhãn **`Nên cải thiện`**; nhấn **`+ Thêm học phần`** để bổ sung môn tự chọn/tốt nghiệp hoặc **`+ Thêm học kỳ`** để mở rộng lộ trình tối đa đến **12 học kỳ**.

### 5.3. Tab Kế hoạch học kỳ (CN-06)

- **Điều phối kế hoạch tín chỉ:** Phân bổ môn học qua từng học kỳ và đối chiếu định mức tín chỉ đăng ký theo Khoản 2 Điều 7 QĐ 1175/QĐ-KHTN (Chương trình đại trà: tối thiểu **14 TC** và tối đa **25 TC/học kỳ chính**, học kỳ hè tối đa **12 TC**; Chương trình Tiên tiến/CLC: tối thiểu **10 TC** và tối đa **22 TC/học kỳ chính**).
- **Xếp thời khóa biểu Portal:** Chọn **Học phần**, **Thứ** (`Thứ 2` – `Thứ 7`), **Cơ sở học** (**227 Nguyễn Văn Cừ** hoặc **Linh Trung**), **Loại buổi học** (`Lý thuyết`, `Thực hành`, `Bài tập`), **Tiết bắt đầu** và **Số tiết**, sau đó nhấn **`Thêm lịch Portal`**.
  - Hệ thống tự động quy đổi khung giờ tiết học theo Khoản 7 Điều 6 QĐ 1175/QĐ-KHTN (*Cơ sở Nguyễn Văn Cừ*: Tiết 1 từ `06g40` đến Tiết 15 kết thúc `20g30`; *Cơ sở Linh Trung*: Tiết 1 từ `07g30` đến Tiết 10 kết thúc `17g00`).
  - Tự động chặn dữ liệu nhập ngoài khung tiết và cảnh báo viền đỏ kèm nhãn **`Trùng tiết`** nếu phát hiện giao nhau về thời gian.

### 5.4. Tab Mô phỏng điểm (CN-07)

Hoạt động như một môi trường thử nghiệm độc lập (**Sandbox**), không ghi đè lên bảng điểm thật ở Tab Học phần:
- **Dự báo ĐTBTL "What-If":** Nhập điểm giả định qua ô số hoặc thanh trượt để xem tức thì ĐTBTL dự báo và xếp loại tốt nghiệp theo công thức:
  $$\text{ĐTBTL}' = \frac{S + \sum (a'_i \cdot n'_i)}{N + \sum n'_i}$$
  *(Trong đó $S$ là tổng tích điểm hệ 10 $\times$ tín chỉ hiện có, $N$ là số tín chỉ đạt đã tính ĐTBTL, $a'_i$ và $n'_i$ lần lượt là điểm giả định và số tín chỉ của môn thứ $i$).*
- **Tính ngược mục tiêu xếp loại tốt nghiệp:** Chọn ngưỡng điểm hệ 10 mong muốn (**Trung bình `5,0`**, **Khá `7,0`**, **Giỏi `8,0`**, **Xuất sắc `9,0`**). Hệ thống tính điểm trung bình tối thiểu $x$ cần đạt trên số tín chỉ chuyên môn còn lại ($R = 138 - N$):
  $$x = \frac{T \times (N + R) - S}{R}$$
  *(Nếu $x > 10,0$, hệ thống báo **`Không khả thi`** để sinh viên cân nhắc học cải thiện).*
- **Lưu kịch bản & Xuất thẻ PNG:** Lưu trữ nhiều kịch bản dự phòng khác nhau và nhấn **`Xuất thẻ tóm tắt`** để tải ảnh `.png` tổng hợp kết quả mô phỏng.

### 5.5. Tab Dữ liệu & Cấu hình (CN-04, CN-05)

- **Tự động lưu (`localStorage`):** Mọi thay đổi được lưu ngay lập tức và kích hoạt lưu bổ sung khi đóng tab (`beforeunload` / `visibilitychange`).
- **Sao lưu & Khôi phục (`Export / Import JSON`):** Nhấn **`Xuất dữ liệu`** để tải về tệp `student_k2026.json`. Khi chuyển thiết bị hoặc trình duyệt, nhấn **`Nhập dữ liệu`** để khôi phục (hệ thống tự động kiểm tra chữ ký `"version": "K2026"` và chuẩn hóa dữ liệu).
- **Đặt lại dữ liệu (`Reset`):** Khôi phục ứng dụng về trạng thái mặc định ban đầu (có hộp thoại xác nhận trước khi thực hiện).

---

## 6. Tổng hợp quy tắc nghiệp vụ theo QĐ 1175/QĐ-KHTN

| Hạng mục nghiệp vụ | Quy tắc áp dụng theo Quy chế đào tạo (QĐ 1175/QĐ-KHTN) |
| :--- | :--- |
| **Cách tính ĐTB và ĐTB tích lũy** | Tính trên **thang điểm 10** theo công thức $A = \frac{\sum_{i=1}^{N} a_i \cdot n_i}{\sum_{i=1}^{N} n_i}$ ($a_i$ làm tròn 1 chữ số thập phân, $n_i$ là số tín chỉ). ĐTB tích lũy chỉ tính các học phần đạt từ **$5,0$ trở lên**; học phần dưới $5,0$ (`D+`, `D`, `F`) chưa tính vào tín chỉ tích lũy. |
| **Phân loại học lực & Hạng tốt nghiệp** | Áp dụng từ khóa tuyển 2021 trở về sau (thang điểm 10): **Xuất sắc** (`9,0 – 10,0`), **Giỏi** (`8,0 đến cận 9,0`), **Khá** (`7,0 đến cận 8,0`), **Trung bình** (`5,0 đến cận 7,0`), **Yếu** (`4,0 đến cận 5,0` – Không đạt), **Kém** (`Dưới 4,0` – Không đạt). |
| **Học lại & Học cải thiện** | Học phần bắt buộc dưới $5,0$ phải học lại; học phần tự chọn dưới $5,0$ có thể học lại hoặc chọn môn tự chọn khác thay thế. Học phần đạt từ $5,0$ trở lên được đăng ký học cải thiện. Điểm lần học cuối là điểm chính thức của học phần. |
| **Giới hạn tín chỉ 4 khối kiến thức** | Mỗi khối kiến thức trong CTĐT Trí tuệ nhân tạo ghi nhận tối đa đúng định mức (**56 / 38 / 34 / 10 TC**). Tổng tín chỉ tích lũy xét tốt nghiệp giữ trần ở mức **138 TC**. |
| **Học phần không tính vào ĐTB** | **Giáo dục quốc phòng – An ninh**, **Giáo dục thể chất** (*Thể dục 1, Thể dục 2*), **Ngoại ngữ (tổng quát)** và **Tin học cơ sở** không tính kết quả thi vào ĐTB học kỳ hay ĐTB tích lũy. |
| **Điều kiện xét tốt nghiệp** | Tích lũy đủ **138 TC** chuyên môn thuộc 4 khối kiến thức, ĐTB tích lũy đạt từ **$5,0$ trở lên**, có chứng chỉ GDQP-AN, hoàn thành GDTC, đạt chuẩn ngoại ngữ, chuẩn tin học và không đang trong thời gian bị kỷ luật đình chỉ hoặc truy cứu trách nhiệm hình sự. |

---

## 7. Giải đáp tình huống thường gặp (FAQ) và Kiểm thử nhanh

- **Tại sao mở ứng dụng trên trình duyệt/thiết bị khác lại không thấy dữ liệu cũ?**  
  Bộ nhớ `localStorage` được cô lập riêng theo từng trình duyệt và từng thiết bị. Hãy dùng nút **Xuất dữ liệu** (`student_k2026.json`) trên thiết bị cũ và **Nhập dữ liệu** trên thiết bị mới để đồng bộ.
- **Có nên dùng ứng dụng trong chế độ Ẩn danh (Incognito) không?**  
  Không nên, vì trình duyệt sẽ xóa toàn bộ `localStorage` ngay khi đóng cửa sổ ẩn danh.
- **Cách cập nhật phiên bản mới từ GitHub khi đã cài PWA trên điện thoại:**  
  Tăng số phiên bản của biến `CACHE_NAME` trong tệp `sw.js` trước khi đẩy code mới lên nhánh `main` để trình duyệt tự động làm mới bộ nhớ đệm.
- **Kịch bản kiểm thử nhanh tính ổn định ngoại tuyến (4 bước):**
  1. Ngắt hoàn toàn kết nối Wi-Fi / 4G trên thiết bị.
  2. Mở ứng dụng, nhập điểm thử (ví dụ `8,5` – quy đổi `A`, `3,5`) cho một học phần tại **Tab Học phần** và kiểm tra sự thay đổi trên **Tab Tiến độ**.
  3. Đóng hoàn toàn trình duyệt hoặc ứng dụng PWA.
  4. Mở lại tệp `index.html` (vẫn tắt mạng) để xác nhận toàn bộ dữ liệu vừa nhập được bảo toàn nguyên vẹn.