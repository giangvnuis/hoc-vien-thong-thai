# Học viên thông thái — Hệ thống thi trực tuyến (Học viện Quân y)

Dựng lại từ bản thiết kế Figma (https://lace-opt-24928134.figma.site), chạy bằng Node.js:

- **client/** — React 19 + Vite + Tailwind CSS v4 (giao diện giống bản Figma)
- **server/** — Node.js + Express, lưu dữ liệu vào file JSON (`server/data/db.json`, tự tạo khi chạy lần đầu)

## Ảnh chụp màn hình

Dữ liệu trong ảnh là dữ liệu mẫu (xem mục “Dữ liệu mẫu để thử chức năng”).

| Trang chủ | Làm bài thi |
| --- | --- |
| ![Trang chủ](docs/screenshots/trang-chu.jpg) | ![Làm bài thi](docs/screenshots/lam-bai.jpg) |

| Kết quả sau khi nộp bài | Bảng xếp hạng |
| --- | --- |
| ![Kết quả](docs/screenshots/ket-qua.jpg) | ![Bảng xếp hạng](docs/screenshots/bang-xep-hang.jpg) |

**Trang quản trị của Ban tổ chức**

| Tổng quan | Quản lý kỳ thi |
| --- | --- |
| ![Tổng quan](docs/screenshots/admin-tong-quan.jpg) | ![Quản lý kỳ thi](docs/screenshots/admin-ky-thi.jpg) |

| Ngân hàng câu hỏi | Quản lý thí sinh |
| --- | --- |
| ![Ngân hàng câu hỏi](docs/screenshots/admin-cau-hoi.jpg) | ![Quản lý thí sinh](docs/screenshots/admin-thi-sinh.jpg) |

| Kết quả & xếp hạng |
| --- |
| ![Kết quả & xếp hạng](docs/screenshots/admin-xep-hang.jpg) |

**Trên điện thoại** (giao diện thí sinh co giãn theo màn hình)

![Điện thoại](docs/screenshots/dien-thoai.jpg)

## Chạy

```bash
npm install
npm run dev        # server http://localhost:3000 + client http://localhost:5173
```

Chạy thử nhanh với dữ liệu mẫu: tắt server, chạy `npm run seed:demo`, bật lại server rồi đăng nhập quản trị bằng `admin@hvqy.edu.vn` / `admin123` (tài khoản mặc định khi chạy dev, **đổi trước khi triển khai** bằng biến môi trường `ADMIN_EMAIL` / `ADMIN_PASSWORD`). Tài khoản thí sinh mẫu: `21DH57A001` / `Demo@1234`.

Production:

```bash
npm run build      # build client → client/dist
npm start          # Express phục vụ cả API lẫn client tại http://localhost:3000
```

## Dữ liệu: không có dữ liệu mẫu

Lần chạy đầu, hệ thống bắt đầu **hoàn toàn trống** (chỉ có tài khoản quản trị). Mọi số liệu trên giao diện đều đến từ dữ liệu thật:

- Học viên: tự đăng ký tài khoản (mật khẩu) hoặc vào thi nhanh.
- Vòng thi (kèm lịch, ma trận, chủ đề), câu hỏi, tin tức, thông tin liên hệ: Ban tổ chức nhập trong trang quản trị.
- Điểm, bảng xếp hạng, thống kê, biểu đồ: tính từ các bài nộp thật.

Khi chưa có dữ liệu, các màn hình hiện trạng thái trống thay vì số liệu giả.

**Thứ tự thiết lập lần đầu** (đăng nhập quản trị):

1. *Ngân hàng câu hỏi* → thêm câu hỏi (chủ đề, mức độ Dễ/Trung bình/Khó), hoặc nhập hàng loạt (xem mục dưới).
2. *Quản lý kỳ thi* → thêm vòng thi và khai báo **tất cả** tại đó: tên, thời gian mở/đóng, thời lượng, số câu, ma trận độ khó (tổng = số câu) và chủ đề lấy câu hỏi. Có nút **Xem thử một đề ngẫu nhiên** để kiểm tra cấu hình.
3. Xong — không cần sinh hay công bố đề. Khi thí sinh bấm vào thi, hệ thống **tự rút một đề riêng cho từng người**: ngẫu nhiên câu hỏi theo đúng ma trận và chủ đề, ngẫu nhiên thứ tự câu và thứ tự đáp án. Tải lại trang vẫn ra đúng đề đã rút.
4. (Tuỳ chọn) *Tin tức & nội dung* → bài viết và thông tin liên hệ Ban tổ chức.
5. Sau khi thí sinh thi xong: *Kết quả & xếp hạng* → **Công bố đáp án chi tiết** để thí sinh xem đáp án khi tra cứu.

Lưu ý: thí sinh chỉ thi được khi vòng thi đang trong khoảng mở – đóng và ngân hàng câu hỏi (trong phạm vi chủ đề đã chọn) đủ số câu cho từng mức độ. Khi đã có thí sinh vào thi, không đổi được số câu, thời lượng, ma trận và chủ đề của vòng đó (vẫn đổi được tên, mô tả, thời gian). Đáp án dạng “Cả A và B”, “Tất cả các ý trên”… (phụ thuộc vị trí) được giữ nguyên thứ tự khi xáo. Muốn có nhiều tuần/vòng, tạo mỗi vòng một mục riêng (VD "Vòng loại – Tuần 1", "Tuần 2").

## Dữ liệu mẫu để thử chức năng

```bash
# tắt server trước, rồi:
npm run seed:demo               # thêm 24 thí sinh, 3 vòng thi (đã đóng / đang mở / sắp diễn ra), 30 bài nộp + xếp hạng
npm run seed:demo -- --remove   # xóa sạch dữ liệu mẫu, không đụng dữ liệu thật
```

Mọi bản ghi mẫu có cờ `demo: true`; vòng thi mẫu có hậu tố “(mẫu)”. Đề, đáp án và điểm được sinh từ ngân hàng câu hỏi hiện có bằng đúng logic chấm của server. Tài khoản thí sinh mẫu (16 người, ví dụ `21DH57A001`) dùng chung mật khẩu `Demo@1234`; 8 thí sinh còn lại là “vào thi nhanh”. Lệnh từ chối chạy khi server còn sống vì server sẽ ghi đè file dữ liệu. **Xóa dữ liệu mẫu trước khi dùng thật.**

## Thí sinh & xuất Excel

Mọi bước hiện dạng popup nổi trên trang chủ:

- **Đăng nhập** (nút trên menu): mã học viên + mật khẩu. Quên mật khẩu thì liên hệ Ban tổ chức: bấm **Đổi mật khẩu** ở *Quản lý thí sinh* để đặt mật khẩu mới (hoặc để hệ thống tạo ngẫu nhiên) rồi gửi cho thí sinh, thí sinh vào rồi tự đổi ở “Thông tin cá nhân”. Đăng nhập xong, nút đó thành menu tài khoản: kết quả của tôi, thông tin cá nhân (sửa hồ sơ, đổi mật khẩu), đăng xuất. Dưới form có “Bạn chưa có tài khoản? Đăng ký ngay” để chuyển sang đăng ký. Mật khẩu được băm bằng scrypt, không lưu dạng chữ.
- **Đăng ký:** thông tin + mật khẩu (từ 8 ký tự, nhập lại để xác nhận) — đăng ký xong vào thẳng phòng chờ, không cần OTP.
- **Thi ngay** (không cần tài khoản): khi có vòng đang mở, nút **Thi ngay** (menu, trang chủ, thẻ vòng thi) mở popup điền họ tên, ngày sinh, giới tính, mã học viên, lớp, số điện thoại rồi vào phòng chờ.

*Quản lý thí sinh* chỉ có thông tin cá nhân thí sinh đã nhập khi đăng ký / vào thi nhanh (họ tên, lớp, ngày sinh, giới tính, số điện thoại, email, hình thức) và nút **Đổi mật khẩu** cho tài khoản quên mật khẩu; lọc theo hình thức, tìm theo tên / mã / lớp / số điện thoại / email, **Xuất Excel**. Kết quả thi nằm ở *Kết quả & xếp hạng*: chọn vòng ở danh sách thả xuống đầu trang, bảng xếp hạng có đủ thông tin cá nhân, lọc theo lớp, tìm kiếm, bấm biểu tượng mắt để xem thông tin thi và bài làm chi tiết của từng thí sinh, và có nút Xuất Excel kết quả theo vòng (hạng, thông tin cá nhân, điểm, thời gian).

## Nhập bộ câu hỏi có sẵn

`server/import/nhom3-400-cau.json` là bộ 400 câu trắc nghiệm "Nhóm 3" (đã tách từ PDF, đối chiếu đáp án với bảng đáp án nhanh ở cuối file). Nhập vào ngân hàng câu hỏi (cần server đang chạy):

```bash
npm run import:questions -- server/import/nhom3-400-cau.json
```

Chạy lại nhiều lần không bị nhân đôi (câu trùng nội dung được bỏ qua). Muốn nhập bộ khác, tạo file JSON cùng định dạng: mỗi câu gồm `type`, `topic`, `level` (Dễ/Trung bình/Khó), `text`, `answers[]`, `correct` (chỉ số 0-based), và tuỳ chọn `explanation`.

Cách thông thường hơn là nhập bằng Excel: trang **Ngân hàng câu hỏi** → **Nhập Excel** → tải file mẫu (.xlsx, có sheet hướng dẫn), điền rồi tải lên. Nếu có dòng lỗi thì không câu nào được nhập và hệ thống nêu rõ từng dòng; câu trùng nội dung được bỏ qua. Chủ đề quản lý ở nút **Chủ đề** (thêm, đổi tên — cập nhật cả câu hỏi và vòng thi đang dùng — và xóa chủ đề chưa có câu hỏi).

**Độ khó của bộ 400 câu** do người soạn hệ thống gán, không có trong PDF gốc: mỗi nguyên tắc (100 nguyên tắc × 4 câu) được xếp một mức theo mức hiểu biết nghiệp vụ cần có — Dễ: đạo đức phổ thông; Trung bình: cần biết quy trình/chuẩn nghề; Khó: tình huống đặc thù, nhiều yếu tố phải cân nhắc. Kết quả: 140 Dễ · 184 Trung bình · 76 Khó. Có thể sửa từng câu trong *Ngân hàng câu hỏi*.

## Biến môi trường (server)

| Biến | Mặc định | Ghi chú |
| --- | --- | --- |
| `PORT` | `3000` | |
| `JWT_SECRET` | ngẫu nhiên mỗi lần chạy | **Bắt buộc** khi `NODE_ENV=production` |
| `ADMIN_EMAIL` | `admin@hvqy.edu.vn` | Tài khoản quản trị, chỉ dùng khi tạo DB lần đầu |
| `ADMIN_PASSWORD` | `admin123` (chỉ khi dev) | **Bắt buộc** khi `NODE_ENV=production` ở lần chạy đầu. Chỉ dùng khi tạo DB lần đầu |
| `DB_FILE` | `server/data/db.json` | |
| `CORS_ORIGIN` | (tắt) | Chỉ cần nếu client chạy khác origin |

Ở chế độ dev, nếu chưa đặt `ADMIN_PASSWORD`, server tạo tài khoản `admin@hvqy.edu.vn` / `admin123` và in cảnh báo.

## Chức năng

| Màn hình | API |
| --- | --- |
| Trang chủ, trang thí sinh | `GET /api/overview` (vòng thi, thống kê, tin tức, liên hệ) |
| Vào thi nhanh (không tài khoản) | `POST /api/enter` |
| Đăng ký tài khoản (trả token) | `POST /api/register` |
| Đăng nhập thí sinh | `POST /api/student/login` |
| Hồ sơ / đổi mật khẩu / quên mật khẩu | `GET`, `PUT /api/student/me`, `POST /api/student/password` |
| Phòng chờ | `GET /api/exam/status` (đồng hồ đếm ngược theo giờ máy chủ) |
| Làm bài | `GET /api/exam` (rút đề riêng lần đầu, không kèm đáp án đúng), `POST /api/exam/submit` (server chấm theo đề riêng đó, mỗi học viên 1 lượt/vòng) |
| Bảng xếp hạng | `GET /api/leaderboard?roundId&className` |
| Tra cứu kết quả (mọi vòng đã thi) | `GET /api/results/lookup?studentId` |
| Đăng nhập BTC | `POST /api/auth/login` |
| Quản trị | `/api/admin/{overview,rounds,questions,topics,participants,ranking,posts,settings}`, nhập câu hỏi: `GET /api/admin/questions/template` (file mẫu) + `POST /api/admin/questions/import` (file .xlsx), xóa nhiều câu: `POST /api/admin/questions/bulk-delete` (`{ ids }`), đổi mật khẩu thí sinh: `POST /api/admin/participants/:code/reset-password` (`{ password }` tùy chọn, bỏ trống thì tạo ngẫu nhiên), kết quả một thí sinh: `GET /api/admin/participants/:code/results`, xuất Excel: `/api/admin/export/{participants,results}` |

## Hạn chế đã biết và đề xuất cho giai đoạn sau

Phần này dành cho người review: những điều **cố ý chưa làm** hoặc làm ở mức demo, để góp ý ưu tiên.

**Định danh và bảo mật**
- Chưa có danh sách học viên gốc để đối chiếu và chưa gửi được OTP (SMS/email) nên đăng ký và “Vào thi nhanh” **không xác thực danh tính**: ai cũng đăng ký / vào thi được bằng mã học viên đúng định dạng (VD `21DH57C001`), mã đã đăng ký tài khoản thì không dùng được vào thi nhanh. Đề xuất: nhập danh sách học viên (Excel) và chỉ cho đăng ký những mã có trong danh sách, kết hợp OTP khi có nhà cung cấp SMS.
- **Quên mật khẩu** xử lý thủ công: thí sinh liên hệ Ban tổ chức, Ban tổ chức đặt mật khẩu mới ở *Quản lý thí sinh*, thí sinh tự đổi lại ở “Thông tin cá nhân”.
- **Tra cứu kết quả chỉ cần mã học viên** (công khai, không có mã tra cứu riêng), nên ai biết mã của người khác đều xem được điểm và, với vòng đã công bố đáp án, cả bài làm chi tiết. Giới hạn 30 lượt / 10 phút / IP. Nếu cần kín hơn: bắt đăng nhập, hoặc chỉ công bố đáp án chi tiết khi thật cần.
- Chỉ có **một tài khoản quản trị** (chưa phân quyền, chưa nhật ký thao tác). Phiên đăng nhập là token tự ký (HMAC), chưa có thu hồi; giới hạn tần suất đăng nhập lưu trong bộ nhớ tiến trình. Triển khai thật cần HTTPS và đặt `JWT_SECRET`, `ADMIN_PASSWORD`.
- Chưa có cơ chế chống gian lận khi thi (phát hiện chuyển tab, giới hạn thiết bị…); mỗi thí sinh chỉ có một lượt thi mỗi vòng và đề rút ngẫu nhiên riêng từng người.

**Hạ tầng và dữ liệu**
- Lưu dữ liệu bằng **file JSON** (`server/data/db.json`), một tiến trình duy nhất: phù hợp demo / số lượng nhỏ. Thi thật nhiều người cùng lúc nên chuyển sang MySQL (hoặc PostgreSQL), thêm sao lưu định kỳ. Hướng dẫn chuyển, mô hình dữ liệu và lược đồ gợi ý: [docs/DATABASE.md](docs/DATABASE.md).
- Thư mục `server/data/` (cơ sở dữ liệu, khóa phiên dev, bản sao lưu) đã nằm trong `.gitignore` — không đưa dữ liệu thí sinh lên GitHub.
- Ảnh hero / giới thiệu ở trang chủ hotlink từ hocvienquany.vn; ảnh tin tức do Ban tổ chức dán đường dẫn. Nên lưu ảnh về máy chủ riêng.

**Chất lượng mã nguồn**
- Chưa có test tự động và CI (đã kiểm thử tay và bằng script trình duyệt khi phát triển).
- Code các trang được khôi phục từ bản build Figma nên một số file cũ (`HomePage`, `Navbar`, `AdminPage`) còn biến cục bộ tên rút gọn (`e`, `t`, `n`…); các file đã viết lại (ExamPage, WaitingPage, các tab quản trị…) dùng tên dễ đọc.
- “Tỷ lệ đạt” ở tab xếp hạng tính theo ngưỡng ≥ 5.0 điểm (hằng số `PASS_SCORE` trong `server/src/routes/admin.js`).

**Ý tưởng tính năng**: gửi thông báo (SMS/email) khi mở vòng thi, xuất kết quả PDF / giấy chứng nhận, nhiều Ban tổ chức với phân quyền, thống kê theo câu hỏi (câu nào sai nhiều), đa ngôn ngữ.
