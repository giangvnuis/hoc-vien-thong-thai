# Hướng dẫn kết nối cơ sở dữ liệu (MySQL)

Tài liệu cho người sẽ chuyển phần lưu trữ từ file JSON sang MySQL. **Repo hiện chưa có mã kết nối MySQL**; giao diện, API và logic nghiệp vụ đã hoàn chỉnh, chỉ cần thay lớp lưu trữ.

## Hiện trạng

- Toàn bộ dữ liệu là **một đối tượng JavaScript trong bộ nhớ**, nạp từ file `server/data/db.json` lúc khởi động và ghi lại cả file sau mỗi thay đổi. Chỉ có `server/src/db.js` biết chuyện này: nó xuất ba hàm `db()` (trả đối tượng dữ liệu, đồng bộ), `save()` (ghi xuống đĩa, đồng bộ) và `nextId(list, prefix)` (sinh mã `Q001`, `R002`…).
- Các nơi dùng dữ liệu: `server/src/routes/public.js`, `exam.js`, `admin.js`, `server/src/domain.js` (tính vòng hiện hành, rút đề, xếp hạng trên mảng trong bộ nhớ) và hai script `server/scripts/*`. Khoảng 45 chỗ gọi `db()` / `save()`.
- **Giao diện (client/) và hợp đồng API (đường dẫn, dữ liệu vào/ra) không phụ thuộc cách lưu trữ.** Giữ nguyên các endpoint và dạng JSON trả về thì không phải sửa gì ở client.

Vì vậy “kết nối MySQL” không chỉ là thêm chuỗi kết nối: phải thay cách đọc/ghi dữ liệu trong server. Có hai hướng:

| | Hướng A: giữ `db()` / `save()` (ít sửa nhất) | Hướng B: truy vấn SQL trực tiếp |
| --- | --- | --- |
| Cách làm | Khởi động: nạp các bảng vào đối tượng trong bộ nhớ. `save()`: ghi các bản ghi đã đổi xuống MySQL (so sánh với bản nạp trước, hoặc đánh dấu bản ghi bẩn), xếp hàng để ghi tuần tự. | Viết lớp truy vấn bất đồng bộ (`await pool.query(...)`), sửa các route sang `async/await`, đưa phần xếp hạng / chọn vòng / chặn nộp trùng xuống SQL. |
| Sửa code | Chủ yếu `db.js` (+ `package.json` thêm `mysql2`). Route, `domain.js` giữ nguyên. | Sửa `public.js`, `exam.js`, `admin.js`, `domain.js`, hai script. |
| Ưu | Ít rủi ro hồi quy, có ngay bảng thật để truy vấn, báo cáo, sao lưu. | Chạy được nhiều tiến trình, không giữ toàn bộ dữ liệu trong RAM. |
| Nhược | Vẫn một tiến trình, dữ liệu nằm trong RAM; mất vài thao tác cuối nếu sập đúng lúc chưa ghi xong. | Nhiều thay đổi, phải kiểm thử lại toàn bộ. |

Gợi ý: làm **hướng A trước** để có MySQL chạy đúng, sau đó chuyển dần từng route sang hướng B nếu cần mở rộng.

## Mô hình dữ liệu (lấy từ dữ liệu thực tế)

Ngày giờ trong JSON là chuỗi ISO 8601 (UTC), riêng `attempts.startedAt` là số mili-giây epoch.

| Bộ sưu tập | Trường |
| --- | --- |
| `admins` | `username`, `name`, `role`, `passwordHash` |
| `settings` | một đối tượng: `organizer`, `contactEmail`, `hotline` |
| `topics` | mảng tên chủ đề tạo trước (chủ đề đang có câu hỏi được tính thêm từ bảng câu hỏi) |
| `questions` | `id`, `type` (`single` / `multiple` / `trueFalse`), `text`, `answers` (mảng chuỗi), `correct` (số, hoặc mảng số nếu `multiple`), `topic`, `level` (`Dễ` / `Trung bình` / `Khó`), `explanation`, `createdAt` |
| `students` | `studentId`, `fullName`, `className`, `birthDate` (`YYYY-MM-DD`), `gender` (`Nam` / `Nữ`), `phone`, `email`, `kind` (`account` / `guest`), `verified`, `passwordHash` (chỉ tài khoản), `createdAt`; trường cũ `trainingSystem` không còn dùng |
| `rounds` | `id`, `name`, `description`, `topics` (mảng, rỗng = tất cả), `questionCount`, `durationMinutes`, `easy`, `medium`, `hard`, `startAt`, `endAt`, `answersPublished` |
| `submissions` | `id`, `studentId`, `fullName`, `className`, `roundId`, `roundName`, `score10`, `correct`, `total`, `durationSec`, `submittedAt`, `review` (mảng `{no, title, yourAnswer, isCorrect}`); trường cũ `lookupCode` không còn dùng |
| `attempts` | `studentId`, `roundId`, `startedAt` (ms), `paper` (đề riêng đã rút: mảng câu hỏi kèm đáp án đã xáo; `null` sau khi nộp) |
| `posts` | `id`, `title`, `category`, `imageUrl`, `sourceUrl`, `publishedAt`, `status` (`published` / bản nháp), `createdAt` |

Bản ghi do script dữ liệu mẫu tạo có thêm cờ `demo: true` (không cần đưa vào MySQL).

## Gợi ý lược đồ MySQL 8 (utf8mb4)

```sql
CREATE DATABASE hoc_vien_thong_thai CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE hoc_vien_thong_thai;

CREATE TABLE admins (
  username      VARCHAR(100) PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  role          VARCHAR(100) NOT NULL,
  password_hash VARCHAR(200) NOT NULL            -- dạng "salt:hash" (scrypt) do server tạo
);

CREATE TABLE settings (
  k VARCHAR(50) PRIMARY KEY,                     -- organizer | contactEmail | hotline
  v VARCHAR(500) NOT NULL DEFAULT ''
);

CREATE TABLE topics (name VARCHAR(120) PRIMARY KEY);

CREATE TABLE questions (
  id          VARCHAR(20) PRIMARY KEY,           -- Q001...
  type        VARCHAR(20)  NOT NULL,             -- single | multiple | trueFalse
  text        TEXT         NOT NULL,
  answers     JSON         NOT NULL,
  correct     JSON         NOT NULL,             -- số hoặc mảng số
  topic       VARCHAR(120) NOT NULL,
  level       VARCHAR(20)  NOT NULL,             -- Dễ | Trung bình | Khó
  explanation TEXT NULL,
  created_at  DATETIME(3)  NOT NULL,
  INDEX idx_q_topic_level (topic, level)
);

CREATE TABLE students (
  student_id    VARCHAR(20) PRIMARY KEY,         -- VD 21DH57C001
  full_name     VARCHAR(100) NOT NULL,
  class_name    VARCHAR(20)  NOT NULL DEFAULT '',
  birth_date    DATE NULL,
  gender        VARCHAR(5)  NULL,                -- Nam | Nữ
  phone         VARCHAR(20) NOT NULL DEFAULT '',
  email         VARCHAR(100) NOT NULL DEFAULT '',
  kind          VARCHAR(10) NOT NULL,            -- account | guest
  verified      TINYINT(1)  NOT NULL DEFAULT 0,
  password_hash VARCHAR(200) NULL,
  created_at    DATETIME(3) NOT NULL,
  INDEX idx_s_class (class_name)
);

CREATE TABLE rounds (
  id               VARCHAR(20) PRIMARY KEY,      -- R001...
  name             VARCHAR(150) NOT NULL,
  description      VARCHAR(500) NOT NULL DEFAULT '',
  topics           JSON NOT NULL,                -- [] = tất cả chủ đề
  question_count   INT NOT NULL,
  duration_minutes INT NOT NULL,
  easy INT NOT NULL, medium INT NOT NULL, hard INT NOT NULL,
  start_at         DATETIME(3) NULL,
  end_at           DATETIME(3) NULL,
  answers_published TINYINT(1) NOT NULL DEFAULT 0
);

CREATE TABLE submissions (
  id           VARCHAR(20) PRIMARY KEY,          -- S + 8 ký tự
  student_id   VARCHAR(20) NOT NULL,
  round_id     VARCHAR(20) NOT NULL,
  full_name    VARCHAR(100) NOT NULL,            -- ảnh chụp tại lúc nộp; đổi hồ sơ thì server cập nhật lại
  class_name   VARCHAR(20)  NOT NULL DEFAULT '',
  round_name   VARCHAR(150) NOT NULL,
  score10      DECIMAL(4,1) NOT NULL,
  correct      INT NOT NULL,
  total        INT NOT NULL,
  duration_sec INT NOT NULL,
  submitted_at DATETIME(3) NOT NULL,
  review       JSON NOT NULL,
  UNIQUE KEY uq_sub (student_id, round_id),      -- mỗi học viên 1 lượt / vòng
  INDEX idx_rank (round_id, score10 DESC, duration_sec),   -- xếp hạng: điểm cao, rồi thời gian ngắn
  FOREIGN KEY (student_id) REFERENCES students(student_id),
  FOREIGN KEY (round_id)   REFERENCES rounds(id)
);

CREATE TABLE attempts (
  student_id VARCHAR(20) NOT NULL,
  round_id   VARCHAR(20) NOT NULL,
  started_at BIGINT NOT NULL,                    -- epoch mili-giây (server tính đồng hồ theo giờ máy chủ)
  paper      JSON NULL,                          -- đề riêng; NULL sau khi nộp
  PRIMARY KEY (student_id, round_id),
  FOREIGN KEY (student_id) REFERENCES students(student_id),
  FOREIGN KEY (round_id)   REFERENCES rounds(id)
);

CREATE TABLE posts (
  id           VARCHAR(20) PRIMARY KEY,          -- P001...
  title        VARCHAR(300) NOT NULL,
  category     VARCHAR(60)  NOT NULL DEFAULT '',
  image_url    VARCHAR(500) NOT NULL DEFAULT '',
  source_url   VARCHAR(500) NOT NULL DEFAULT '',
  published_at DATETIME(3) NULL,
  status       VARCHAR(20) NOT NULL,             -- published | draft
  created_at   DATETIME(3) NOT NULL
);
```

Lưu ý khi ánh xạ:
- Đổi tên trường camelCase ↔ snake_case ở một chỗ (hàm đọc/ghi), để phần còn lại của server vẫn thấy đúng dạng JSON như hiện nay.
- Xóa vòng thi chỉ được khi chưa có bài nộp (server kiểm tra ở `DELETE /api/admin/rounds/:id`, đồng thời xóa các lượt `attempts` của vòng đó); hiện chưa có chức năng xóa thí sinh. Nếu bật khóa ngoại thì giữ đúng thứ tự xóa này.
- Chống nộp trùng và rút đề trùng lúc nhiều người bấm cùng lúc nên dựa vào các khóa duy nhất ở trên, không chỉ kiểm tra trong code.
- Mã `Q001` / `R001`… hiện sinh bằng `nextId`; có thể giữ nguyên hoặc chuyển sang cột tự tăng, nhưng client đang hiển thị và dùng các mã dạng này.

## Chuyển dữ liệu hiện có sang MySQL

Dữ liệu cũ nằm trong `server/data/db.json` (không có trên GitHub). Viết một script một lần: đọc file JSON, chèn từng bộ sưu tập vào bảng tương ứng (thứ tự: `admins`, `settings`, `topics`, `rounds`, `questions`, `students`, `submissions`, `attempts`, `posts`). Với database mới (trống), nhập dữ liệu có sẵn trong repo bằng API, không phụ thuộc cơ sở dữ liệu:
- **Câu hỏi (400 câu):** `npm run import:questions -- server/import/nhom3-400-cau.json` (server đang chạy; chạy lại không bị nhân đôi).
- **Tin tức (5 bài):** `server/import/tin-tuc.json` — nhập ở trang quản trị (*Tin tức & nội dung → Tạo bài viết*) hoặc gọi `POST /api/admin/posts` với từng phần tử trong file.
- Thí sinh, vòng thi, bài nộp: không có dữ liệu thật để chuyển (Ban tổ chức tạo mới); muốn dữ liệu thử thì dùng `npm run seed:demo` (hiện chỉ chạy với chế độ file JSON).

## Cấu hình đề xuất

Thêm biến môi trường (và mô tả vào README / `.env.example`), giữ chế độ file JSON làm mặc định để chạy thử không cần MySQL:

```
DB_DRIVER=mysql            # bỏ trống = file JSON như hiện nay
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=...
MYSQL_PASSWORD=...
MYSQL_DATABASE=hoc_vien_thong_thai
```

Không commit mật khẩu cơ sở dữ liệu; `.env` đã nằm trong `.gitignore`.

## Kiểm thử lại sau khi chuyển

Repo chưa có test tự động, nên cần thử tay (hoặc viết test) các luồng: đăng ký / đăng nhập / đổi mật khẩu thí sinh · vào thi nhanh · rút đề và tải lại trang vẫn ra đúng đề · nộp bài (chặn nộp lần hai, chấm điểm) · bảng xếp hạng và tra cứu theo mã học viên · quản trị: thêm / sửa / xóa vòng thi, câu hỏi (cả nhập Excel và xóa hàng loạt), đổi mật khẩu thí sinh, xuất Excel, công bố đáp án, tin tức.
