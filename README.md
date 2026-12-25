<div align="center">

# HIẾU TÂM CLINIC

## HỆ THỐNG ĐẶT LỊCH HẸN KHÁM BỆNH CHO PHÒNG KHÁM

**Đồ án cơ sở ngành Công nghệ thông tin**

**ĐẠI HỌC TRÀ VINH**  
**TRƯỜNG KỸ THUẬT VÀ CÔNG NGHỆ**  
**KHOA CÔNG NGHỆ THÔNG TIN**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-005C84?style=for-the-badge&logo=mysql&logoColor=white)

**Vĩnh Long, năm 2026**

</div>

---

## 1. Thông tin đồ án

| Nội dung | Thông tin |
|---|---|
| Tên đề tài | Hệ thống đặt lịch hẹn khám bệnh cho phòng khám |
| Tên sản phẩm | Hiếu Tâm Clinic |
| Học phần | Thực tập đồ án cơ sở ngành |
| Sinh viên thực hiện | Thạch Văn Hiếu |
| Mã số sinh viên | 110124230 |
| Lớp | DA24TTB |
| Ngành | Công nghệ thông tin |
| Khoa | Công nghệ thông tin |
| Trường | Trường Kỹ thuật và Công nghệ |
| Đơn vị đào tạo | Đại học Trà Vinh |
| Giảng viên hướng dẫn | ThS. Trần Văn Nam |
| Thời gian thực hiện | 12/10/2026 đến 28/12/2026 |
| Loại sản phẩm | Ứng dụng web |
| Kiến trúc | Client-Server, REST API |
| Hệ quản trị cơ sở dữ liệu | MySQL |

---

## 2. Giới thiệu

Hiếu Tâm Clinic là ứng dụng web mô phỏng quy trình đặt lịch hẹn khám bệnh và điều phối lịch khám tại một phòng khám đa khoa quy mô vừa và nhỏ.

Hệ thống hỗ trợ bệnh nhân tra cứu chuyên khoa, lựa chọn bác sĩ, ngày khám và khung giờ còn trống. Bệnh nhân có thể gửi yêu cầu đặt lịch, theo dõi trạng thái và hủy lịch hẹn mà không cần đăng ký tài khoản.

Bác sĩ sử dụng hệ thống để theo dõi ca trực, xem danh sách bệnh nhân đã đặt lịch và cập nhật trạng thái lịch hẹn thuộc phạm vi phụ trách.

Quản trị viên thực hiện xét duyệt yêu cầu đặt lịch, quản lý chuyên khoa, hồ sơ bác sĩ, ca trực, theo dõi tài khoản và thống kê tình hình đặt lịch của phòng khám.

Đề tài tập trung giải quyết các vấn đề liên quan đến việc kiểm tra lịch làm việc, ngăn đặt trùng khung giờ, quản lý thời gian giữ chỗ và duy trì tính nhất quán của dữ liệu khi nhiều yêu cầu được gửi đồng thời.

> **Lưu ý:** Hiếu Tâm Clinic là sản phẩm phục vụ học tập và nghiên cứu trong phạm vi đồ án cơ sở ngành. Phòng khám và dữ liệu sử dụng trong hệ thống mang tính mô phỏng.

---

## 3. Mục tiêu đề tài

### 3.1. Mục tiêu chung

Xây dựng website hỗ trợ đặt lịch hẹn khám bệnh trực tuyến và quản lý lịch khám trên một nguồn dữ liệu tập trung, phục vụ ba nhóm người dùng gồm bệnh nhân, bác sĩ và quản trị viên.

### 3.2. Mục tiêu cụ thể

- Hỗ trợ bệnh nhân chủ động lựa chọn chuyên khoa, bác sĩ và thời gian khám.
- Cho phép đặt lịch, tra cứu và hủy lịch hẹn trực tuyến.
- Hỗ trợ gửi email thông báo về tình trạng yêu cầu đặt lịch.
- Giúp bác sĩ theo dõi ca trực và lịch hẹn thuộc phạm vi phụ trách.
- Hỗ trợ quản trị viên tiếp nhận, xét duyệt và điều phối lịch khám.
- Kiểm tra tính hợp lệ của khung giờ trước khi tiếp nhận yêu cầu.
- Hạn chế tình trạng đặt trùng lịch khi nhiều yêu cầu được gửi đồng thời.
- Quản lý thời gian giữ chỗ đối với lịch hẹn đang chờ duyệt.
- Thực hiện xác thực, phân quyền và bảo vệ thông tin tài khoản.
- Xây dựng cơ sở dữ liệu quan hệ và kiểm thử các nghiệp vụ chính.

---

## 4. Tổng quan hệ thống

| Thành phần | Số lượng |
|---|---:|
| Nhóm người dùng | 3 |
| Trang HTML | 6 |
| REST API | 29 |
| Bảng dữ liệu | 10 |
| Chuyên khoa mẫu | 8 |
| Bác sĩ mẫu | 8 |
| Tài khoản mẫu | 9 |
| Hồ sơ bệnh nhân mẫu | 22 |
| Ca trực theo ngày | 40 |
| Bản ghi lịch làm việc theo tuần | 88 |
| Lịch hẹn mẫu | 28 |
| Trạng thái lịch hẹn | 6 |
| Bước đặt lịch khám | 5 |
| Kịch bản kiểm thử chính | 16 |

Các số liệu mẫu được tổng hợp từ cấu trúc và dữ liệu khởi tạo của hệ thống. Số lượng bản ghi thực tế có thể thay đổi trong quá trình sử dụng và kiểm thử.

---

## 5. Chức năng hệ thống

### 5.1. Bệnh nhân

Bệnh nhân sử dụng các chức năng công khai mà không cần đăng nhập.

#### Tra cứu thông tin

- Xem thông tin giới thiệu phòng khám.
- Xem danh sách chuyên khoa.
- Xem danh sách bác sĩ.
- Tìm kiếm bác sĩ theo tên.
- Lọc bác sĩ theo chuyên khoa.
- Xem thông tin chi tiết, học vị, kinh nghiệm và phòng khám của bác sĩ.
- Xem ngày khám và khung giờ còn trống.
- Xem các câu hỏi thường gặp.

#### Đặt lịch khám

- Lựa chọn chuyên khoa.
- Lựa chọn bác sĩ.
- Lựa chọn ngày khám.
- Lựa chọn khung giờ khám.
- Nhập thông tin bệnh nhân.
- Gửi yêu cầu đặt lịch.
- Nhận mã lịch hẹn sau khi gửi thành công.
- Theo dõi trạng thái yêu cầu đặt lịch.

#### Tra cứu và hủy lịch hẹn

- Tra cứu bằng mã lịch hẹn kết hợp với số điện thoại hoặc email.
- Xem thông tin bác sĩ, chuyên khoa, ngày khám và giờ khám.
- Theo dõi trạng thái lịch hẹn.
- Hủy lịch hẹn khi trạng thái cho phép.
- Nhập lý do hủy lịch nếu cần.

#### Thông báo và liên hệ

- Hỗ trợ gửi email thông báo tiếp nhận yêu cầu.
- Hỗ trợ gửi email xác nhận lịch hẹn.
- Hỗ trợ gửi email thông báo từ chối yêu cầu.
- Gửi thông tin liên hệ đến phòng khám.

### 5.2. Bác sĩ

- Đăng nhập bằng tài khoản được cấp.
- Xem thông tin tổng quan.
- Theo dõi ca trực sắp tới.
- Xem danh sách lịch hẹn thuộc phạm vi phụ trách.
- Xem thông tin bệnh nhân đã đăng ký.
- Tìm kiếm lịch hẹn theo từ khóa.
- Lọc lịch hẹn theo ngày khám và trạng thái.
- Hoàn tất lịch hẹn đã xác nhận.
- Hủy lịch hẹn đã xác nhận.
- Thay đổi mật khẩu cá nhân.
- Đăng xuất khỏi hệ thống.

Bác sĩ chỉ được phép truy cập và cập nhật những lịch hẹn thuộc phạm vi phụ trách của mình.

### 5.3. Quản trị viên

#### Quản lý tổng quan

- Theo dõi tổng số lịch hẹn.
- Theo dõi số lượng bệnh nhân.
- Theo dõi số yêu cầu đang chờ duyệt.
- Theo dõi số lịch hẹn đã hủy, bị từ chối hoặc hết hạn.
- Xem biểu đồ lịch hẹn trong bảy ngày gần nhất.
- Xem tỷ lệ lịch hẹn theo chuyên khoa.
- Xem danh sách lịch hẹn gần đây.

#### Quản lý lịch hẹn

- Xem danh sách yêu cầu đặt lịch.
- Tìm kiếm theo mã lịch hẹn, họ tên hoặc số điện thoại.
- Lọc lịch hẹn theo trạng thái.
- Theo dõi thời hạn giữ chỗ.
- Tiếp nhận thông báo khi có yêu cầu mới.
- Xác nhận yêu cầu đặt lịch.
- Từ chối yêu cầu kèm lý do.
- Hoàn tất hoặc hủy lịch hẹn đã xác nhận.

#### Quản lý chuyên khoa

- Xem danh sách chuyên khoa.
- Thêm chuyên khoa.
- Chỉnh sửa thông tin chuyên khoa.
- Thay đổi trạng thái hoạt động.
- Xóa chuyên khoa khi đáp ứng điều kiện ràng buộc dữ liệu.

#### Quản lý bác sĩ

- Xem danh sách bác sĩ.
- Tạo tài khoản và hồ sơ bác sĩ.
- Chỉnh sửa thông tin cá nhân và chuyên môn.
- Phân công chuyên khoa.
- Cập nhật thông tin phòng khám.
- Tạm ngưng tài khoản.
- Kích hoạt lại tài khoản.

#### Quản lý ca trực

- Xem danh sách ca trực theo ngày.
- Tìm kiếm ca trực theo bác sĩ và khoảng thời gian.
- Thêm ca trực.
- Chỉnh sửa ca trực.
- Xóa ca trực.
- Thiết lập thời lượng khung giờ khám.
- Kiểm tra lịch hẹn liên quan trước khi chỉnh sửa hoặc xóa ca trực.

#### Quản lý tài khoản

- Xem danh sách tài khoản.
- Tìm kiếm tài khoản.
- Lọc tài khoản theo vai trò.
- Thay đổi mật khẩu cá nhân.
- Đăng xuất khỏi hệ thống.

---

## 6. Quy trình đặt lịch khám

Quy trình đặt lịch được tổ chức thành năm bước.

| Bước | Nội dung | Mô tả |
|---|---|---|
| 1 | Chọn chuyên khoa | Lựa chọn chuyên khoa phù hợp với nhu cầu khám |
| 2 | Chọn bác sĩ | Xem và lựa chọn bác sĩ thuộc chuyên khoa |
| 3 | Chọn ngày khám | Lựa chọn ngày còn khung giờ khả dụng |
| 4 | Chọn khung giờ | Lựa chọn thời gian khám còn trống |
| 5 | Xác nhận thông tin | Nhập thông tin bệnh nhân và gửi yêu cầu đặt lịch |

```mermaid
flowchart TD
    A([Bắt đầu]) --> B[Chọn chuyên khoa]
    B --> C[Chọn bác sĩ]
    C --> D[Chọn ngày khám]
    D --> E[Chọn khung giờ]
    E --> F[Nhập thông tin bệnh nhân]
    F --> G[Gửi yêu cầu đặt lịch]
    G --> H{Dữ liệu hợp lệ?}
    H -- Không --> F
    H -- Có --> I{Khung giờ còn trống?}
    I -- Không --> E
    I -- Có --> J[Lưu lịch hẹn chờ duyệt]
    J --> K[Tạo mã lịch hẹn]
    K --> L[Ghi thông báo vào hàng đợi email]
    L --> M[Hiển thị kết quả đặt lịch]
    M --> N([Kết thúc])
```

Sau khi gửi yêu cầu thành công, hệ thống tạo mã lịch hẹn theo định dạng `HT-YYYYMMDD-NNN`.

Ví dụ: `HT-20261218-001`.

Bệnh nhân sử dụng mã này cùng số điện thoại hoặc email đã đăng ký để tra cứu và hủy lịch hẹn.

---

## 7. Quy tắc nghiệp vụ

### 7.1. Thời gian làm việc

| Nội dung | Quy định |
|---|---|
| Buổi sáng mặc định | 08:00 đến 11:30 |
| Buổi chiều mặc định | 13:30 đến 17:00 |
| Thứ Hai đến thứ Sáu | Làm việc hai buổi theo lịch mặc định |
| Thứ Bảy | Làm việc buổi sáng theo lịch mặc định |
| Chủ nhật | Nghỉ |
| Thời lượng khám mặc định | 30 phút |
| Thời lượng được thiết lập | 15, 30, 45 hoặc 60 phút |
| Thời gian giữ chỗ mặc định | 60 phút |
| Khoảng thời gian đặt lịch | Từ ngày hiện tại đến hết ngày 31/12 của năm kế tiếp |

### 7.2. Thứ tự ưu tiên xác định lịch làm việc

Hệ thống xác định lịch làm việc của bác sĩ theo thứ tự ưu tiên sau.

| Ưu tiên | Nguồn lịch | Quy tắc |
|---:|---|---|
| 1 | Chủ nhật | Phòng khám nghỉ |
| 2 | Lịch ngoại lệ | Đóng cửa hoặc áp dụng giờ làm việc riêng |
| 3 | Ca trực theo ngày | Sử dụng ca trực được thiết lập cho ngày khám |
| 4 | Lịch làm việc theo tuần | Sử dụng lịch làm việc lặp lại theo thứ |
| 5 | Lịch mặc định | Áp dụng khi bác sĩ chưa có lịch tuần đang hoạt động và không có nguồn ưu tiên cao hơn |

Ca trực theo ngày thay thế lịch tuần của ngày tương ứng. Trường hợp tất cả ca trực của ngày đó đã bị hủy, hệ thống không tự động quay lại sử dụng lịch tuần.

Lịch tuần và lịch ngoại lệ hiện được thiết lập trực tiếp trong cơ sở dữ liệu.

### 7.3. Quản lý trạng thái lịch hẹn

Hệ thống sử dụng sáu trạng thái lịch hẹn.

| Trạng thái | Ý nghĩa | Giữ khung giờ |
|---|---|---|
| `pending` | Chờ duyệt | Có, trong thời hạn giữ chỗ |
| `confirmed` | Đã xác nhận | Có |
| `completed` | Đã hoàn tất | Có |
| `cancelled` | Đã hủy | Không |
| `rejected` | Bị từ chối | Không |
| `expired` | Hết hạn giữ chỗ | Không |

```mermaid
stateDiagram-v2
    [*] --> pending: Gửi yêu cầu đặt lịch

    pending --> confirmed: Quản trị viên xác nhận
    pending --> rejected: Từ chối hoặc phát sinh xung đột
    pending --> expired: Quá hạn giữ chỗ
    pending --> cancelled: Bệnh nhân hủy

    confirmed --> completed: Bác sĩ hoặc quản trị viên hoàn tất
    confirmed --> cancelled: Hủy lịch theo quyền hạn

    completed --> [*]
    cancelled --> [*]
    rejected --> [*]
    expired --> [*]
```

### 7.4. Chống đặt trùng lịch

Hệ thống kết hợp các cơ chế kiểm tra và ràng buộc dữ liệu sau.

- Kiểm tra trạng thái hoạt động của bác sĩ.
- Kiểm tra ngày khám và thời gian làm việc.
- Kiểm tra thời điểm bắt đầu và kết thúc của khung giờ.
- Kiểm tra các khoảng thời gian giao nhau của cùng bác sĩ hoặc cùng phòng.
- Sử dụng giao dịch cơ sở dữ liệu và câu lệnh `SELECT ... FOR UPDATE`.
- Sử dụng ràng buộc `UNIQUE` trên cột sinh tự động `active_slot_lock`.
- Sử dụng `idempotency_key` để hạn chế tạo lịch hẹn trùng khi gửi lại yêu cầu.
- Sử dụng `request_fingerprint` để đối chiếu nội dung yêu cầu.

Khi phát hiện xung đột lịch hẹn, máy chủ trả về mã HTTP `409 Conflict`.

### 7.5. Quản lý thời gian giữ chỗ

- Yêu cầu đặt lịch hợp lệ được tạo ở trạng thái `pending`.
- Thời gian giữ chỗ mặc định là 60 phút.
- Thời hạn giữ chỗ được lưu tại cột `hold_expires_at`.
- Tiến trình nền kiểm tra lịch hẹn quá hạn mỗi 60 giây.
- Hệ thống còn kiểm tra thời hạn trước các thao tác đọc hoặc cập nhật lịch hẹn liên quan.
- Khi hết hạn, lịch hẹn chuyển sang trạng thái `expired`.
- Khung giờ được giải phóng để bệnh nhân khác có thể đăng ký.

### 7.6. Gửi email thông báo

Hệ thống sử dụng mô hình Transactional Outbox để xử lý email bất đồng bộ.

Ba loại thông báo được hỗ trợ gồm:

| Sự kiện | Nội dung thông báo |
|---|---|
| `received` | Đã tiếp nhận yêu cầu đặt lịch |
| `confirmed` | Lịch hẹn đã được xác nhận |
| `rejected` | Yêu cầu đặt lịch bị từ chối |

Thông tin email được ghi vào bảng `appointment_email_outbox` trong cùng giao dịch với dữ liệu lịch hẹn.

Tiến trình nền kiểm tra hàng đợi mỗi 10 giây và xử lý tối đa 10 email trong một lượt.

| Trạng thái email | Ý nghĩa |
|---|---|
| `queued` | Đang chờ gửi |
| `sending` | Đang xử lý gửi |
| `sent` | Máy chủ gửi thư đã chấp nhận email |
| `retry` | Chờ thực hiện lại sau khi gặp lỗi |

Trạng thái `sent` phản ánh kết quả xử lý gửi thư tại máy chủ, chưa đủ để xác nhận email đã xuất hiện trong hộp thư của người nhận.

---

## 8. Công nghệ sử dụng

### 8.1. Giao diện người dùng

| Công nghệ | Mục đích sử dụng |
|---|---|
| HTML5 | Xây dựng cấu trúc trang web |
| CSS3 | Định dạng và thiết kế giao diện |
| JavaScript ES6+ | Xử lý tương tác và nghiệp vụ phía trình duyệt |
| Fetch API | Gửi yêu cầu HTTP đến máy chủ |
| Web Storage | Lưu thông tin xác thực trên trình duyệt |
| CSS Grid | Xây dựng bố cục dạng lưới |
| Flexbox | Sắp xếp các thành phần giao diện |
| Media Query | Điều chỉnh giao diện theo kích thước màn hình |
| Chart.js | Hiển thị biểu đồ thống kê |
| Font Awesome | Hiển thị biểu tượng |
| Google Fonts | Cung cấp phông chữ Be Vietnam Pro |
| SVG | Hiển thị biểu tượng chuyên khoa và ảnh minh họa |

### 8.2. Máy chủ

| Công nghệ | Mục đích sử dụng |
|---|---|
| Node.js | Môi trường thực thi JavaScript phía máy chủ |
| Express.js | Xây dựng và tổ chức REST API |
| mysql2 | Kết nối và truy vấn MySQL |
| jsonwebtoken | Tạo và xác thực JWT |
| bcryptjs | Băm và đối chiếu mật khẩu |
| dotenv | Quản lý biến môi trường |
| cors | Kiểm soát nguồn truy cập API từ trình duyệt |
| Nodemailer | Gửi email thông qua SMTP |
| Nodemon | Hỗ trợ phát triển và khởi động lại máy chủ |

### 8.3. Cơ sở dữ liệu

| Thành phần | Thông tin |
|---|---|
| Hệ quản trị | MySQL |
| Phiên bản chạy thử | 8.0.46 |
| Tên cơ sở dữ liệu | `hieu_tam_clinic` |
| Storage Engine | InnoDB |
| Bộ ký tự | utf8mb4 |
| Collation | utf8mb4_unicode_ci |
| Số bảng | 10 |

### 8.4. Công cụ phát triển

- Visual Studio Code.
- MySQL Workbench.
- Git và GitHub.
- Draw.io.
- Figma.
- Google Chrome và Microsoft Edge.

---

## 9. Kiến trúc hệ thống

Hệ thống được xây dựng theo kiến trúc Client-Server. Giao diện người dùng và máy chủ trao đổi dữ liệu thông qua REST API với định dạng JSON.

```mermaid
flowchart TB
    subgraph USER["Người sử dụng"]
        A[Bệnh nhân]
        B[Bác sĩ]
        C[Quản trị viên]
    end

    subgraph FRONTEND["Giao diện người dùng"]
        D[HTML - CSS - JavaScript]
        E[Fetch API]
    end

    subgraph BACKEND["Máy chủ Node.js và Express.js"]
        F[REST API]
        G[Xác thực và phân quyền]
        H[Xử lý nghiệp vụ]
        I[Dịch vụ lịch khám]
        J[Dịch vụ email]
    end

    subgraph DATA["Lưu trữ và dịch vụ"]
        K[(MySQL)]
        L[Máy chủ SMTP]
    end

    A --> D
    B --> D
    C --> D

    D --> E
    E <-->|HTTP và JSON| F

    F --> G
    G --> H

    H --> I
    H --> K
    I --> K

    J <--> K
    J --> L
```

### 9.1. Lớp giao diện

Tiếp nhận thao tác của người dùng, kiểm tra dữ liệu đầu vào, gửi yêu cầu đến máy chủ và hiển thị kết quả.

### 9.2. Lớp xử lý nghiệp vụ

Tiếp nhận yêu cầu HTTP, xác thực tài khoản đối với các API nội bộ, kiểm tra quyền truy cập và thực hiện các quy tắc nghiệp vụ.

### 9.3. Lớp dữ liệu

Lưu trữ thông tin tài khoản, bệnh nhân, bác sĩ, chuyên khoa, lịch làm việc, lịch hẹn, hàng đợi email và nội dung liên hệ.

---

## 10. Cấu trúc thư mục

```text
Hieu Tam Clinic/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── bookingController.js
│   │   ├── doctorController.js
│   │   └── patientController.js
│   ├── middleware/
│   │   └── rateLimit.js
│   ├── routes/
│   │   └── api.js
│   ├── services/
│   │   ├── appointmentEmailOutbox.js
│   │   ├── appointmentHoldService.js
│   │   ├── doctorScheduleService.js
│   │   └── emailService.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── database/
│   └── csdl.sql
│
├── frontend/
│   ├── css/
│   ├── images/
│   ├── js/
│   │   ├── about.js
│   │   ├── admin.js
│   │   ├── api.js
│   │   ├── doctor.js
│   │   ├── main.js
│   │   └── patient.js
│   ├── index.html
│   ├── about.html
│   ├── contact.html
│   ├── login.html
│   ├── doctor.html
│   └── admin.html
│
└── README.md
```

Cấu trúc trên trình bày các thư mục và tệp chính phục vụ hoạt động của hệ thống.

| Thư mục | Chức năng |
|---|---|
| `backend/config` | Cấu hình kết nối cơ sở dữ liệu |
| `backend/controllers` | Tiếp nhận và xử lý yêu cầu |
| `backend/middleware` | Kiểm tra xác thực, phân quyền và giới hạn tần suất |
| `backend/routes` | Khai báo các đường dẫn API |
| `backend/services` | Xử lý nghiệp vụ và các tác vụ nền |
| `database` | Khởi tạo cấu trúc và dữ liệu mẫu |
| `frontend` | Chứa giao diện và tài nguyên phía trình duyệt |

---

## 11. Thiết kế cơ sở dữ liệu

Cơ sở dữ liệu `hieu_tam_clinic` gồm 10 bảng.

| STT | Tên bảng | Chức năng |
|---:|---|---|
| 1 | `users` | Lưu tài khoản quản trị viên và bác sĩ |
| 2 | `specialties` | Lưu thông tin chuyên khoa |
| 3 | `doctors` | Lưu hồ sơ chuyên môn của bác sĩ |
| 4 | `patients` | Lưu thông tin bệnh nhân |
| 5 | `doctor_shifts` | Lưu ca trực theo ngày |
| 6 | `doctor_weekly_schedules` | Lưu lịch làm việc theo tuần |
| 7 | `doctor_schedule_exceptions` | Lưu ngày nghỉ và lịch ngoại lệ |
| 8 | `appointments` | Lưu thông tin lịch hẹn |
| 9 | `appointment_email_outbox` | Lưu hàng đợi email |
| 10 | `contact_messages` | Lưu nội dung liên hệ |

### 11.1. Mối quan hệ giữa các bảng

```mermaid
erDiagram
    USERS ||--o| DOCTORS : "tai khoan"
    SPECIALTIES ||--o{ DOCTORS : "chuyen khoa"

    DOCTORS ||--o{ DOCTOR_SHIFTS : "ca truc"
    DOCTORS ||--o{ DOCTOR_WEEKLY_SCHEDULES : "lich tuan"
    DOCTORS ||--o{ DOCTOR_SCHEDULE_EXCEPTIONS : "ngoai le"

    PATIENTS ||--o{ APPOINTMENTS : "dat lich"
    DOCTORS ||--o{ APPOINTMENTS : "phu trach"
    SPECIALTIES ||--o{ APPOINTMENTS : "thuoc khoa"
    DOCTOR_SHIFTS ||--o{ APPOINTMENTS : "khung gio"

    USERS o|--o{ APPOINTMENTS : "xet duyet"

    APPOINTMENTS ||--o{ APPOINTMENT_EMAIL_OUTBOX : "thong bao"

    CONTACT_MESSAGES {
        int id PK
        string full_name
        string phone
        string email
        string subject
        text message
    }
```

Bảng `contact_messages` hoạt động độc lập với các bảng còn lại.

### 11.2. Quản lý thông tin bệnh nhân

Bệnh nhân không cần tạo tài khoản đăng nhập. Thông tin được lưu trong bảng `patients`.

Số điện thoại được sử dụng để nhận diện hồ sơ bệnh nhân.

- Khi số điện thoại chưa tồn tại, hệ thống tạo hồ sơ mới.
- Khi số điện thoại đã tồn tại, hệ thống cập nhật thông tin hồ sơ tương ứng.
- Mỗi lần đặt lịch hợp lệ tạo một bản ghi lịch hẹn trong bảng `appointments`.
- Thông tin bệnh nhân tại thời điểm đặt lịch được lưu riêng để phục vụ việc tra cứu lịch sử.

### 11.3. Dữ liệu khởi tạo

| Bảng | Số bản ghi |
|---|---:|
| `users` | 9 |
| `specialties` | 8 |
| `doctors` | 8 |
| `patients` | 22 |
| `doctor_shifts` | 40 |
| `doctor_weekly_schedules` | 88 |
| `doctor_schedule_exceptions` | 0 |
| `appointments` | 28 |
| `appointment_email_outbox` | 0 |
| `contact_messages` | 0 |

Tệp khởi tạo cơ sở dữ liệu được lưu tại [database/csdl.sql](database/csdl.sql).

---

## 12. Danh sách REST API

Hệ thống được thiết kế với 29 REST API, phân thành bốn nhóm chức năng.

### 12.1. API xác thực

| STT | Phương thức | Đường dẫn | Chức năng |
|---:|---|---|---|
| 1 | POST | `/api/auth/login` | Đăng nhập |
| 2 | POST | `/api/auth/change-password` | Thay đổi mật khẩu |

### 12.2. API công khai

| STT | Phương thức | Đường dẫn | Chức năng |
|---:|---|---|---|
| 3 | GET | `/api/public/specialties` | Lấy danh sách chuyên khoa |
| 4 | GET | `/api/public/doctors` | Lấy danh sách bác sĩ |
| 5 | GET | `/api/public/doctors/:doctorId/dates` | Lấy ngày khám khả dụng |
| 6 | GET | `/api/public/doctors/:doctorId/slots` | Lấy khung giờ khám |
| 7 | POST | `/api/public/appointments` | Tạo lịch hẹn |
| 8 | POST | `/api/public/appointments/lookup` | Tra cứu lịch hẹn |
| 9 | POST | `/api/public/appointments/cancel` | Hủy lịch hẹn |
| 10 | POST | `/api/public/contact` | Gửi thông tin liên hệ |

### 12.3. API dành cho bác sĩ

| STT | Phương thức | Đường dẫn | Chức năng |
|---:|---|---|---|
| 11 | GET | `/api/doctor/dashboard` | Xem tổng quan |
| 12 | GET | `/api/doctor/appointments` | Xem và lọc lịch hẹn |
| 13 | PATCH | `/api/doctor/appointments/:id/status` | Cập nhật trạng thái lịch hẹn |

### 12.4. API dành cho quản trị viên

| STT | Phương thức | Đường dẫn | Chức năng |
|---:|---|---|---|
| 14 | GET | `/api/admin/stats` | Xem thống kê |
| 15 | GET | `/api/admin/specialties` | Xem chuyên khoa |
| 16 | POST | `/api/admin/specialties` | Thêm chuyên khoa |
| 17 | PATCH | `/api/admin/specialties/:id` | Cập nhật chuyên khoa |
| 18 | DELETE | `/api/admin/specialties/:id` | Xóa chuyên khoa |
| 19 | GET | `/api/admin/doctors` | Xem danh sách bác sĩ |
| 20 | POST | `/api/admin/doctors` | Thêm bác sĩ |
| 21 | PUT | `/api/admin/doctors/:id` | Cập nhật hồ sơ bác sĩ |
| 22 | PATCH | `/api/admin/doctors/:id/status` | Cập nhật trạng thái bác sĩ |
| 23 | GET | `/api/admin/shifts` | Xem ca trực |
| 24 | POST | `/api/admin/shifts` | Thêm ca trực |
| 25 | PUT | `/api/admin/shifts/:id` | Cập nhật ca trực |
| 26 | DELETE | `/api/admin/shifts/:id` | Xóa ca trực |
| 27 | GET | `/api/admin/appointments` | Xem danh sách lịch hẹn |
| 28 | PATCH | `/api/admin/appointments/:id/status` | Cập nhật trạng thái lịch hẹn |
| 29 | GET | `/api/admin/users` | Xem danh sách tài khoản |

### 12.5. Mã phản hồi HTTP

| Mã | Ý nghĩa |
|---:|---|
| 200 | Yêu cầu được xử lý thành công |
| 201 | Tạo dữ liệu thành công |
| 400 | Dữ liệu đầu vào không hợp lệ |
| 401 | Chưa xác thực hoặc thông tin xác thực không hợp lệ |
| 403 | Không có quyền truy cập hoặc tài khoản bị khóa |
| 404 | Không tìm thấy dữ liệu |
| 409 | Xung đột dữ liệu hoặc lịch hẹn |
| 429 | Vượt giới hạn tần suất yêu cầu |
| 500 | Lỗi xử lý phía máy chủ |

Chi tiết khai báo API được lưu tại [backend/routes/api.js](backend/routes/api.js).

---

## 13. Xác thực và bảo mật

Hệ thống áp dụng các cơ chế sau trong phạm vi đồ án.

| Cơ chế | Mục đích |
|---|---|
| JSON Web Token | Xác thực tài khoản |
| Role-based Authorization | Kiểm tra quyền truy cập theo vai trò |
| bcryptjs | Băm mật khẩu trước khi lưu |
| Parameterized Query | Hạn chế nguy cơ SQL Injection |
| Input Validation | Kiểm tra dữ liệu đầu vào |
| HTML Escaping | Hạn chế nguy cơ XSS |
| CORS | Kiểm soát nguồn truy cập từ trình duyệt |
| Rate Limiting | Giới hạn tần suất yêu cầu |
| Environment Variables | Quản lý thông tin cấu hình |
| Database Transaction | Duy trì tính nhất quán dữ liệu |
| Idempotency Key | Hạn chế tạo dữ liệu trùng khi gửi lại |

### 13.1. Thông số cấu hình

| Nội dung | Giá trị |
|---|---|
| Thời hạn JWT mặc định | 8 giờ |
| Độ dài khóa bí mật JWT tối thiểu | 32 byte |
| Hệ số chi phí bcrypt | 10 |
| Giới hạn đăng nhập | 5 lượt trong 15 phút |
| Giới hạn nhóm API công khai có kiểm soát | 30 lượt trong 15 phút |

Các API đặt lịch, tra cứu, hủy lịch và gửi liên hệ sử dụng chung hạn mức của nhóm API công khai.

Bộ đếm đăng nhập hoạt động độc lập với bộ đếm của nhóm API công khai.

### 13.2. Bảo vệ thông tin cấu hình

- Không đưa tệp `.env` chứa thông tin xác thực lên GitHub.
- Không công khai khóa bí mật JWT.
- Không sử dụng mật khẩu tài khoản cá nhân làm dữ liệu thử nghiệm.
- Không công khai thông tin xác thực SMTP.
- Thay đổi mật khẩu mẫu trước khi đưa hệ thống ra môi trường sử dụng thực tế.

---

## 14. Hướng dẫn cài đặt

### 14.1. Yêu cầu môi trường

| Phần mềm | Phiên bản hoặc yêu cầu |
|---|---|
| Node.js | v24.21.0 trong môi trường chạy thử |
| npm | Đi kèm Node.js |
| MySQL | 8.0.46 trong môi trường chạy thử |
| MySQL Workbench | Quản lý và khởi tạo cơ sở dữ liệu |
| Git | Tải và quản lý mã nguồn |
| Trình duyệt | Google Chrome, Microsoft Edge hoặc Firefox |

### 14.2. Tải mã nguồn

Mở Terminal và thực hiện:

```bash
git clone https://github.com/VanHieu1809-creator/csn-da24ttb-thachvanhieu-datlichkhambenh.git
```

Di chuyển vào thư mục dự án:

```bash
cd csn-da24ttb-thachvanhieu-datlichkhambenh
```

### 14.3. Khởi tạo cơ sở dữ liệu

1. Khởi động dịch vụ MySQL.
2. Mở MySQL Workbench.
3. Kết nối đến máy chủ MySQL.
4. Mở tệp `database/csdl.sql`.
5. Thực thi tệp SQL trên môi trường cài đặt mới.
6. Kiểm tra cơ sở dữ liệu `hieu_tam_clinic`.

Có thể kiểm tra danh sách bảng bằng câu lệnh:

```sql
USE hieu_tam_clinic;

SHOW TABLES;
```

Kiểm tra dữ liệu mẫu:

```sql
SELECT COUNT(*) AS tong_bac_si
FROM doctors;

SELECT COUNT(*) AS tong_benh_nhan
FROM patients;

SELECT COUNT(*) AS tong_lich_hen
FROM appointments;
```

> **Lưu ý:** Sao lưu dữ liệu hiện có trước khi thực thi lại tệp SQL khởi tạo. Nên sử dụng cơ sở dữ liệu thử nghiệm riêng.

### 14.4. Cài đặt thư viện

Di chuyển vào thư mục máy chủ:

```bash
cd backend
```

Cài đặt các thư viện phụ thuộc:

```bash
npm install
```

### 14.5. Cấu hình biến môi trường

Tạo tệp `.env` từ tệp `.env.example` trong thư mục `backend`.

Đối với Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Đối với Linux hoặc macOS:

```bash
cp .env.example .env
```

Cập nhật cấu hình phù hợp với môi trường cài đặt.

```env
# Server
PORT=80

# MySQL
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=hieu_tam_clinic

# JWT
JWT_SECRET=replace_with_a_random_secret_at_least_32_bytes
JWT_EXPIRES_IN=8h

# SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=

# Appointment
APPOINTMENT_HOLD_MINUTES=60
```

Các giá trị trên là mẫu tham khảo. Cần thay thế thông tin kết nối và khóa bí mật trước khi chạy.

Có thể tạo khóa bí mật ngẫu nhiên bằng Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Sao chép kết quả vào biến `JWT_SECRET` trong tệp `.env`.

Nếu chưa cấu hình SMTP, hệ thống vẫn có thể lưu yêu cầu đặt lịch. Thông báo email sẽ được xử lý theo cơ chế hàng đợi và thử gửi lại.

### 14.6. Khởi động máy chủ

Tại thư mục `backend`, thực hiện:

```bash
npm start
```

Sau khi máy chủ khởi động thành công, mở trình duyệt và truy cập địa chỉ tương ứng với cổng đã cấu hình.

---

## 15. Địa chỉ truy cập

Khi máy chủ sử dụng cổng 80:

| Trang | Địa chỉ |
|---|---|
| Trang chủ | [http://localhost](http://localhost) |
| Trang giới thiệu | [http://localhost/about.html](http://localhost/about.html) |
| Trang liên hệ | [http://localhost/contact.html](http://localhost/contact.html) |
| Trang đăng nhập | [http://localhost/login.html](http://localhost/login.html) |
| Cổng bác sĩ | [http://localhost/doctor.html](http://localhost/doctor.html) |
| Trang quản trị | [http://localhost/admin.html](http://localhost/admin.html) |

Nếu sử dụng cổng khác, cần bổ sung số cổng vào địa chỉ truy cập.

Ví dụ khi sử dụng cổng 3000:

```text
http://localhost:3000
```

---

## 16. Tài khoản thử nghiệm

Dữ liệu khởi tạo gồm một tài khoản quản trị viên và tám tài khoản bác sĩ.

| Vai trò | Số lượng | Phương thức truy cập |
|---|---:|---|
| Quản trị viên | 1 | Đăng nhập bằng email và mật khẩu |
| Bác sĩ | 8 | Đăng nhập bằng email và mật khẩu |
| Bệnh nhân | Không yêu cầu tài khoản | Truy cập trực tiếp trang chủ |

Thông tin tài khoản thử nghiệm được trình bày trong Phụ lục A.4 của báo cáo đồ án.

Các tài khoản mẫu chỉ phục vụ mục đích học tập, kiểm thử và trình diễn sản phẩm.

---

## 17. Kiểm thử hệ thống

Hệ thống được kiểm thử theo các kịch bản nghiệp vụ, kết hợp đối chiếu phản hồi HTTP, dữ liệu MySQL và giao diện người dùng.

### 17.1. Danh sách kịch bản kiểm thử

| Mã | Nội dung kiểm thử | Kết quả |
|---|---|---|
| TC01 | Tạo lịch hẹn hợp lệ và giữ chỗ | Đạt |
| TC02 | Ngăn đặt khung giờ đã có người đặt | Đạt |
| TC03 | Kiểm tra định dạng số điện thoại và email | Đạt |
| TC04 | Kiểm tra Chủ nhật, giờ ngoài ca và giờ đã qua | Đạt |
| TC05 | Kiểm tra chống gửi lặp yêu cầu | Đạt |
| TC06 | Kiểm tra đặt lịch đồng thời | Đạt |
| TC07 | Kiểm tra duyệt và từ chối lịch hẹn | Đạt |
| TC08 | Kiểm tra hết hạn giữ chỗ | Đạt |
| TC09 | Kiểm tra hủy lịch và đặt lại | Đạt |
| TC10 | Kiểm tra hàng đợi email khi có và thiếu SMTP | Đạt |
| TC11 | Kiểm tra hiển thị và mã hóa dữ liệu chứa thẻ script | Đạt |
| TC12 | Kiểm tra xác thực và phân quyền API | Đạt |
| TC13 | Kiểm tra quyền truy cập của tài khoản bị khóa | Đạt |
| TC14 | Kiểm tra quyền cập nhật lịch hẹn của bác sĩ khác | Đạt |
| TC15 | Kiểm tra giới hạn tần suất đăng nhập | Đạt |
| TC16 | Kiểm tra tính độc lập giữa các bộ đếm tần suất | Đạt |

**Kết quả ghi nhận ngày 20/12/2026: 16/16 kịch bản chính đạt yêu cầu theo tiêu chí kiểm thử của báo cáo.**

Kết quả được ghi nhận trên dữ liệu mô phỏng và phiên bản trước đợt cập nhật giao diện ngày 24/12/2026.

### 17.2. Kiểm thử đặt lịch đồng thời

Kịch bản TC06 sử dụng 10 yêu cầu độc lập gửi đồng thời đến cùng một khung giờ của một bác sĩ.

| Nội dung | Kết quả |
|---|---:|
| Ngày thực hiện kiểm thử | 20/12/2026 |
| Ngày khám | 21/12/2026 |
| Khung giờ | 09:00 |
| Tổng số yêu cầu | 10 |
| Số phản hồi HTTP 201 | 1 |
| Số phản hồi HTTP 409 | 9 |
| Số lịch hẹn giữ khung giờ | 1 |

Kết quả cho thấy hệ thống ngăn được việc tạo nhiều lịch hẹn cùng hiệu lực trong tình huống thử nghiệm này.

### 17.3. Kiểm thử thời gian giữ chỗ

Kịch bản TC08 sử dụng thời hạn giữ chỗ rút ngắn còn một phút để kiểm tra quá trình hết hạn.

Sau 65 giây, yêu cầu duyệt trả về HTTP 409, lịch hẹn chuyển sang trạng thái `expired` và khung giờ được giải phóng.

### 17.4. Kiểm thử hàng đợi email

| Nội dung | Có cấu hình SMTP | Thiếu cấu hình SMTP |
|---|---|---|
| Phản hồi API đặt lịch | HTTP 201 | HTTP 201 |
| Trạng thái hàng đợi | `sent` | `retry` |
| Lưu lịch hẹn | Thành công | Thành công |

Việc kiểm thử tập trung vào trạng thái xử lý tại hàng đợi. Chưa xác minh đầy đủ việc nhận thư trong hộp thư của người nhận.

### 17.5. Kiểm thử giới hạn tần suất

| Kịch bản | Kết quả |
|---|---|
| Đăng nhập sai liên tiếp | Năm lượt đầu trả 401, lượt thứ sáu trả 429 |
| Tra cứu sai liên tiếp | 30 lượt đầu trả 404, lượt thứ 31 trả 429 |
| Tra cứu sai rồi đăng nhập hợp lệ | Yêu cầu đăng nhập hợp lệ trả 200 |
| Thời gian chờ khi bị giới hạn trong đợt thử | 900 giây |

Kết quả kiểm thử chi tiết được trình bày trong Chương 4 và Phụ lục C của báo cáo đồ án.

---

## 18. Phạm vi và hạn chế

Hệ thống được xây dựng trong phạm vi mô phỏng hoạt động của một phòng khám đa khoa quy mô vừa và nhỏ.

Một số giới hạn hiện tại gồm:

- Chưa triển khai vận hành tại cơ sở y tế thực tế.
- Chưa thực hiện khảo sát trực tiếp tại phòng khám.
- Chưa xây dựng giao diện quản lý lịch tuần và lịch ngoại lệ.
- Chưa kiểm thử khả năng chịu tải ở quy mô lớn.
- Chưa kiểm chứng đầy đủ trường hợp nhiều bác sĩ sử dụng chung một phòng.
- Chưa xác minh đầy đủ ba loại email tại hộp thư người nhận.
- Các chức năng giao diện bổ sung sau ngày 20/12/2026 cần được kiểm thử lại trên phiên bản hoàn chỉnh.
- Bộ đếm giới hạn tần suất hiện được lưu trong bộ nhớ của tiến trình máy chủ.
- JWT được lưu trong localStorage, cần tiếp tục đánh giá phương án bảo vệ thông tin xác thực khi triển khai thực tế.

Các nghiệp vụ nằm ngoài phạm vi đồ án gồm:

- Chẩn đoán bệnh.
- Kê đơn thuốc.
- Quản lý hồ sơ bệnh án điện tử.
- Thanh toán viện phí.
- Quản lý bảo hiểm y tế.
- Khám bệnh từ xa.
- Nhắc lịch tự động qua SMS hoặc Zalo.

---

## 19. Hướng phát triển

### 19.1. Hoàn thiện quản lý lịch làm việc

- Xây dựng giao diện quản lý lịch làm việc theo tuần.
- Quản lý ngày nghỉ và lịch ngoại lệ.
- Hỗ trợ điều chỉnh lịch làm việc khi bác sĩ thay đổi ca trực.

### 19.2. Mở rộng chức năng thông báo

- Nhắc lịch khám trước thời gian hẹn.
- Tích hợp thông báo qua SMS hoặc Zalo.
- Bổ sung email thông báo khi bệnh nhân hủy lịch.
- Xây dựng giao diện quản lý nội dung liên hệ.

### 19.3. Tăng cường bảo mật

- Nghiên cứu sử dụng cookie HttpOnly.
- Bổ sung cơ chế thu hồi phiên đăng nhập.
- Tăng cường phòng chống CSRF.
- Triển khai HTTPS.
- Xây dựng cơ chế sao lưu và phục hồi dữ liệu.

### 19.4. Nâng cao khả năng xử lý đồng thời

- Xây dựng bộ kiểm thử tự động.
- Kiểm thử các trường hợp nhiều bác sĩ sử dụng chung phòng.
- Đánh giá hiệu năng khi số lượng yêu cầu tăng.
- Sử dụng bộ lưu trữ dùng chung để đồng bộ giới hạn tần suất khi triển khai nhiều tiến trình máy chủ.

### 19.5. Thử nghiệm trong môi trường thực tế

- Khảo sát quy trình tiếp nhận bệnh nhân tại phòng khám.
- Thu thập ý kiến của bệnh nhân, bác sĩ và quản trị viên.
- Điều chỉnh chức năng theo nhu cầu sử dụng thực tế.
- Đánh giá khả năng triển khai và vận hành hệ thống.

---

## 20. Tài liệu tham khảo

Một số tài liệu và nền tảng được sử dụng trong quá trình tìm hiểu, phân tích và xây dựng hệ thống.

### Giáo trình và tài liệu chuyên ngành

- Đoàn Thanh Nghị, Giáo trình Lập trình Web.
- Nguyễn Đình Thuân và Mai Xuân Hùng, Giáo trình Phát triển ứng dụng Web.
- Đoàn Thanh Nghị và Nguyễn Minh Vi, Giáo trình Nguyên lý hệ quản trị cơ sở dữ liệu.
- Phan Tấn Quốc, Giáo trình Cơ sở dữ liệu.
- Nguyễn Văn Ba, Phát triển hệ thống hướng đối tượng với UML 2.0 và C++.
- Ngô Bá Hùng và Phạm Thế Phi, Giáo trình Mạng máy tính.

### Nền tảng đặt lịch khám tham khảo

- [Bệnh viện Nhân dân Gia Định](https://apps.apple.com/us/app/-/id6741556151)
- [BookingCare](https://bookingcare.vn/)
- [Medpro](https://medpro.vn/)
- [Zocdoc](https://www.zocdoc.com/)

### Tài liệu kỹ thuật

- [Node.js](https://nodejs.org/)
- [Express.js](https://expressjs.com/)
- [MySQL Reference Manual](https://dev.mysql.com/doc/)
- [Nodemailer](https://nodemailer.com/)
- [JSON Web Token - RFC 7519](https://www.rfc-editor.org/info/rfc7519)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP Cross Site Scripting Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)

Danh mục tài liệu tham khảo đầy đủ được trình bày trong báo cáo đồ án.

---

## 21. Tác giả

| Nội dung | Thông tin |
|---|---|
| Họ và tên | Thạch Văn Hiếu |
| Mã số sinh viên | 110124230 |
| Lớp | DA24TTB |
| Ngành | Công nghệ thông tin |
| Trường | Đại học Trà Vinh |
| GitHub | [VanHieu1809-creator](https://github.com/VanHieu1809-creator) |

**Kho mã nguồn**

[https://github.com/VanHieu1809-creator/csn-da24ttb-thachvanhieu-datlichkhambenh](https://github.com/VanHieu1809-creator/csn-da24ttb-thachvanhieu-datlichkhambenh)

---

## 22. Lời cảm ơn

Em xin chân thành cảm ơn ThS. Trần Văn Nam đã trực tiếp hướng dẫn, góp ý và hỗ trợ em trong quá trình thực hiện đồ án cơ sở ngành.

Em xin cảm ơn quý thầy cô Khoa Công nghệ thông tin, Trường Kỹ thuật và Công nghệ, Đại học Trà Vinh đã truyền đạt những kiến thức và kỹ năng cần thiết để em có thể vận dụng vào quá trình phân tích, thiết kế và xây dựng hệ thống.

---

<div align="center">

**HIẾU TÂM CLINIC**

Hệ thống đặt lịch hẹn khám bệnh cho phòng khám

**Thạch Văn Hiếu | DA24TTB | Đại học Trà Vinh**

Đồ án cơ sở ngành Công nghệ thông tin | 2026

</div>
