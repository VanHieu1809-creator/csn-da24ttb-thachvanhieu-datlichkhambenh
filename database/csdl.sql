DROP DATABASE IF EXISTS hieu_tam_clinic;
CREATE DATABASE hieu_tam_clinic CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hieu_tam_clinic;

-- 1. Bảng users: Tài khoản đăng nhập (Admin & Bác sĩ)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('admin', 'doctor') NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_role_active (role, is_active)
) ENGINE=InnoDB;

-- 2. Bảng specialties: Danh mục 8 chuyên khoa
CREATE TABLE specialties (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    code VARCHAR(30) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    icon_name VARCHAR(50) DEFAULT 'noi-tong-quat.svg',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Bảng doctors: Thông tin hồ sơ bác sĩ
CREATE TABLE doctors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    specialty_id INT NOT NULL,
    degree VARCHAR(80) NOT NULL DEFAULT 'BS.CKI',
    phone VARCHAR(20) NOT NULL,
    bio TEXT,
    room_number VARCHAR(50) NOT NULL DEFAULT 'Phòng 101 – Tầng 1',
    experience_years INT NOT NULL DEFAULT 5,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_doctor_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_doctor_specialty FOREIGN KEY (specialty_id) REFERENCES specialties(id) ON DELETE RESTRICT,
    INDEX idx_doctor_specialty (specialty_id, is_active)
) ENGINE=InnoDB;

-- 4. Bảng patients: Hồ sơ bệnh nhân
CREATE TABLE patients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL,
    date_of_birth DATE NULL,
    gender ENUM('Nam', 'Nữ', 'Khác') DEFAULT 'Nam',
    address VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_patient_phone (phone),
    INDEX idx_patient_email (email)
) ENGINE=InnoDB;

-- 5. Bảng doctor_shifts: Ca trực của bác sĩ
CREATE TABLE doctor_shifts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT NOT NULL,
    shift_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    slot_duration INT NOT NULL DEFAULT 30,
    status ENUM('active', 'cancelled') NOT NULL DEFAULT 'active',
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_shift_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    CONSTRAINT chk_shift_time CHECK (end_time > start_time),
    INDEX idx_shift_lookup (doctor_id, shift_date, status)
) ENGINE=InnoDB;

-- Lịch tuần lặp lại
CREATE TABLE doctor_weekly_schedules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT NOT NULL,
    weekday TINYINT UNSIGNED NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    slot_duration INT NOT NULL DEFAULT 30,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    is_demo TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_weekly_schedule_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    CONSTRAINT chk_weekly_schedule_weekday CHECK (weekday BETWEEN 0 AND 6),
    CONSTRAINT chk_weekly_schedule_time CHECK (end_time > start_time),
    UNIQUE KEY uq_weekly_schedule_interval (doctor_id, weekday, start_time, end_time),
    INDEX idx_weekly_schedule_lookup (doctor_id, is_active, weekday)
) ENGINE=InnoDB;

-- Ngoại lệ lịch trực
CREATE TABLE doctor_schedule_exceptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT NOT NULL,
    exception_date DATE NOT NULL,
    is_closed TINYINT(1) NOT NULL DEFAULT 1,
    start_time TIME NULL,
    end_time TIME NULL,
    slot_duration INT NULL,
    note VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_schedule_exception_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    CONSTRAINT chk_schedule_exception_time CHECK (
        is_closed = 1 OR (start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time)
    ),
    UNIQUE KEY uq_schedule_exception_date (doctor_id, exception_date),
    INDEX idx_schedule_exception_lookup (doctor_id, exception_date)
) ENGINE=InnoDB;

-- 6. Bảng appointments: Lịch hẹn khám bệnh
CREATE TABLE appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    appointment_code VARCHAR(25) NOT NULL UNIQUE,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    specialty_id INT NOT NULL,
    shift_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    slot_time TIME NOT NULL,
    end_time TIME NOT NULL,
    patient_name VARCHAR(100) NOT NULL,
    patient_phone VARCHAR(20) NOT NULL,
    patient_email VARCHAR(120) NOT NULL,
    patient_dob DATE NULL,
    patient_gender ENUM('Nam', 'Nữ', 'Khác') DEFAULT 'Nam',
    reason TEXT NOT NULL,
    status ENUM('pending', 'confirmed', 'completed', 'cancelled', 'rejected', 'expired') NOT NULL DEFAULT 'pending',
    hold_expires_at DATETIME NULL,
    schedule_source ENUM('clinic', 'demo') NOT NULL DEFAULT 'clinic',
    idempotency_key VARCHAR(64) NULL,
    request_fingerprint CHAR(64) NULL,
    reviewed_by INT NULL,
    reviewed_at DATETIME NULL,
    doctor_notes TEXT NULL,
    cancel_reason VARCHAR(255) NULL,
    active_slot_lock VARCHAR(60) GENERATED ALWAYS AS (
        CASE WHEN status IN ('pending', 'confirmed', 'completed')
        THEN CONCAT(doctor_id, '_', appointment_date, '_', slot_time)
        ELSE NULL END
    ) STORED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_appt_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE RESTRICT,
    CONSTRAINT fk_appt_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE RESTRICT,
    CONSTRAINT fk_appt_specialty FOREIGN KEY (specialty_id) REFERENCES specialties(id) ON DELETE RESTRICT,
    CONSTRAINT fk_appt_shift FOREIGN KEY (shift_id) REFERENCES doctor_shifts(id) ON DELETE RESTRICT,
    CONSTRAINT fk_appointment_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY uq_active_doctor_slot (active_slot_lock),
    UNIQUE KEY uq_appointment_idempotency (idempotency_key),
    INDEX idx_appt_date_status (appointment_date, status),
    INDEX idx_appt_doctor_date (doctor_id, appointment_date),
    INDEX idx_appointment_hold_expiry (status, hold_expires_at),
    INDEX idx_appt_lookup_verify (appointment_code, patient_phone)
) ENGINE=InnoDB;

-- 7. Hàng đợi gửi email lịch hẹn
CREATE TABLE appointment_email_outbox (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    appointment_id INT NOT NULL,
    event_type ENUM('received', 'confirmed', 'rejected') NOT NULL,
    recipient VARCHAR(120) NOT NULL,
    payload JSON NOT NULL,
    status ENUM('queued', 'sending', 'retry', 'sent') NOT NULL DEFAULT 'queued',
    attempt_count INT UNSIGNED NOT NULL DEFAULT 0,
    next_attempt_at DATETIME NOT NULL,
    lease_until DATETIME NULL,
    last_error VARCHAR(1000) NULL,
    sent_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_appointment_email_appointment
        FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
    UNIQUE KEY uq_appointment_email_event (appointment_id, event_type),
    INDEX idx_appointment_email_delivery (status, next_attempt_at, lease_until)
) ENGINE=InnoDB;

-- 8. Bảng contact_messages: Lưu tin nhắn từ trang Liên hệ
CREATE TABLE contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(120) NULL,
    subject VARCHAR(150) NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================================
-- DỮ LIỆU MẪU (Admin: 18092006 | Bác sĩ: 123456)
-- =====================================================================

INSERT INTO users (id, email, password_hash, full_name, role, is_active) VALUES
(1, 'admin@hieutam.vn', '$2a$10$JWz/bMHiT1eThD1Wyc0QourkvQRLLJnrY7R56pPNtonZLjqyUvXE6', 'Quản Trị Viên Hiếu Tâm', 'admin', 1),
(2, 'bs.minhtriet@hieutam.vn', '$2a$10$p4FLztT8rsgdDLQI7G03UOSnXCZuFqag1GzWVFOt6dOvX2m2Qy85W', 'Nguyễn Minh Triết', 'doctor', 1),
(3, 'bs.thanhha@hieutam.vn', '$2a$10$p4FLztT8rsgdDLQI7G03UOSnXCZuFqag1GzWVFOt6dOvX2m2Qy85W', 'Lê Thanh Hà', 'doctor', 1),
(4, 'bs.hoangnam@hieutam.vn', '$2a$10$p4FLztT8rsgdDLQI7G03UOSnXCZuFqag1GzWVFOt6dOvX2m2Qy85W', 'Trần Hoàng Nam', 'doctor', 1),
(5, 'bs.phuongthao@hieutam.vn', '$2a$10$p4FLztT8rsgdDLQI7G03UOSnXCZuFqag1GzWVFOt6dOvX2m2Qy85W', 'Vũ Phương Thảo', 'doctor', 1),
(6, 'bs.quochuy@hieutam.vn', '$2a$10$p4FLztT8rsgdDLQI7G03UOSnXCZuFqag1GzWVFOt6dOvX2m2Qy85W', 'Đặng Quốc Huy', 'doctor', 1),
(7, 'bs.thuylinh@hieutam.vn', '$2a$10$p4FLztT8rsgdDLQI7G03UOSnXCZuFqag1GzWVFOt6dOvX2m2Qy85W', 'Phạm Thùy Linh', 'doctor', 1),
(8, 'bs.minhtuan@hieutam.vn', '$2a$10$p4FLztT8rsgdDLQI7G03UOSnXCZuFqag1GzWVFOt6dOvX2m2Qy85W', 'Hoàng Minh Tuấn', 'doctor', 1),
(9, 'bs.ngocmai@hieutam.vn', '$2a$10$p4FLztT8rsgdDLQI7G03UOSnXCZuFqag1GzWVFOt6dOvX2m2Qy85W', 'Nguyễn Ngọc Mai', 'doctor', 1);

INSERT INTO specialties (id, name, code, description, icon_name, is_active) VALUES
(1, 'Nội tổng quát', 'NOI-TQ', 'Khám, chẩn đoán và điều trị các bệnh lý nội khoa tổng quát, tim mạch, hô hấp, tiêu hóa...', 'noi-tong-quat.svg', 1),
(2, 'Tim mạch', 'TIM-MACH', 'Chẩn đoán chuyên sâu bệnh lý tim mạch, huyết áp, rối loạn nhịp tim, suy tim...', 'tim-mach.svg', 1),
(3, 'Nhi khoa', 'NHI-KHOA', 'Tư vấn dinh dưỡng, khám bệnh lý và điều trị các bệnh lý ở trẻ em từ sơ sinh đến tuổi dậy thì.', 'nhi-khoa.svg', 1),
(4, 'Tai mũi họng', 'TMH', 'Khám và điều trị các bệnh lý về tai, mũi, họng, viêm tai giữa, viêm xoang...', 'tai-mui-hong.svg', 1),
(5, 'Da liễu', 'DA-LIEU', 'Khám và điều trị các bệnh lý về da, mụn, nám, chàm, vảy nến, dị ứng...', 'da-lieu.svg', 1),
(6, 'Sản phụ khoa', 'SAN-PK', 'Chăm sóc sức khỏe sinh sản, thai kỳ, kế hoạch hóa gia đình.', 'san-phu-khoa.svg', 1),
(7, 'Cơ xương khớp', 'CXK', 'Khám, chẩn đoán và điều trị các bệnh lý cơ xương khớp, thoái hóa khớp, đau cột sống và chấn thương vận động.', 'co-xuong-khop.svg', 1),
(8, 'Mắt', 'MAT', 'Khám và điều trị các bệnh lý về mắt, đo tật khúc xạ, viêm kết mạc và tầm soát sức khỏe thị lực định kỳ.', 'mat.svg', 1);

INSERT INTO doctors (id, user_id, specialty_id, degree, phone, bio, room_number, experience_years, is_active) VALUES
(1, 2, 1, 'BS.CKII', '0901234501', 'Thăm khám, tư vấn và theo dõi các vấn đề sức khỏe nội khoa thường gặp.', 'Phòng 101 – Tầng 1', 15, 1),
(2, 3, 2, 'ThS.BS',  '0901234502', 'Tư vấn, thăm khám và theo dõi sức khỏe tim mạch.', 'Phòng 201 – Tầng 2', 10, 1),
(3, 4, 5, 'BS.CKI',  '0901234504', 'Thăm khám và tư vấn chăm sóc các vấn đề da liễu thường gặp.', 'Phòng 301 – Tầng 3', 8, 1),
(4, 5, 6, 'ThS.BS',  '0901234503', 'Tư vấn sức khỏe phụ nữ và chăm sóc sức khỏe thai kỳ.', 'Phòng 102 – Tầng 1', 12, 1),
(5, 6, 4, 'BS.CKI',  '0901234505', 'Thăm khám và tư vấn các vấn đề tai, mũi, họng.', 'Phòng 202 – Tầng 2', 9, 1),
(6, 7, 3, 'BS.CKI',  '0901234506', 'Thăm khám và tư vấn chăm sóc sức khỏe trẻ em.', 'Phòng 203 – Tầng 2', 7, 1),
(7, 8, 7, 'BS.CKII', '0901234507', 'Thăm khám và tư vấn các vấn đề cơ, xương và khớp.', 'Phòng 302 – Tầng 3', 8, 1),
(8, 9, 8, 'BS.CKI',  '0901234508', 'Thăm khám và tư vấn chăm sóc sức khỏe đôi mắt.', 'Phòng 204 – Tầng 2', 6, 1);

-- Lịch tuần mẫu cho 8 bác sĩ
INSERT INTO doctor_weekly_schedules (doctor_id, weekday, start_time, end_time, slot_duration, is_demo)
SELECT d.id, w.weekday, t.start_time, t.end_time, 30, 1
FROM doctors d
CROSS JOIN (
    SELECT 0 AS weekday UNION ALL SELECT 1 UNION ALL SELECT 2
    UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
) w
CROSS JOIN (
    SELECT '08:00:00' AS start_time, '11:30:00' AS end_time
    UNION ALL SELECT '13:30:00', '17:00:00'
) t
WHERE w.weekday < 5 OR t.start_time = '08:00:00';

-- Ca trực hôm nay, ngày mai và 6 ngày trước đó để nối đúng shift_id cho lịch hẹn
INSERT INTO doctor_shifts (id, doctor_id, shift_date, start_time, end_time, slot_duration, status) VALUES
-- Hôm nay (CURDATE)
(1,  1, CURDATE(), '08:00:00', '11:30:00', 30, 'active'),
(2,  1, CURDATE(), '13:30:00', '17:00:00', 30, 'active'),
(3,  2, CURDATE(), '08:00:00', '11:30:00', 30, 'active'),
(4,  3, CURDATE(), '08:00:00', '11:30:00', 30, 'active'),
(5,  4, CURDATE(), '08:00:00', '11:30:00', 30, 'active'),
(6,  5, CURDATE(), '08:00:00', '11:30:00', 30, 'active'),
(7,  6, CURDATE(), '08:00:00', '11:30:00', 30, 'active'),
(8,  7, CURDATE(), '08:00:00', '11:30:00', 30, 'active'),
(9,  8, CURDATE(), '08:00:00', '11:30:00', 30, 'active'),
-- Ngày mai (CURDATE + 1)
(10, 1, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(11, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(12, 3, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(13, 4, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '13:30:00', '17:00:00', 30, 'active'),
(14, 5, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(15, 6, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(16, 7, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(17, 8, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
-- 6 ngày trước (CURDATE - 6)
(101, 1, DATE_SUB(CURDATE(), INTERVAL 6 DAY), '08:00:00', '11:30:00', 30, 'active'),
(102, 2, DATE_SUB(CURDATE(), INTERVAL 6 DAY), '08:00:00', '11:30:00', 30, 'active'),
-- 5 ngày trước (CURDATE - 5)
(103, 6, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '08:00:00', '11:30:00', 30, 'active'),
(104, 5, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '08:00:00', '11:30:00', 30, 'active'),
(105, 1, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '08:00:00', '11:30:00', 30, 'active'),
-- 4 ngày trước (CURDATE - 4)
(106, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:00:00', '11:30:00', 30, 'active'),
(107, 2, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:00:00', '11:30:00', 30, 'active'),
(108, 3, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:00:00', '11:30:00', 30, 'active'),
(109, 6, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:00:00', '11:30:00', 30, 'active'),
(110, 4, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:00:00', '11:30:00', 30, 'active'),
-- 3 ngày trước (CURDATE - 3)
(111, 1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '08:00:00', '11:30:00', 30, 'active'),
(112, 2, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '08:00:00', '11:30:00', 30, 'active'),
(113, 5, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '08:00:00', '11:30:00', 30, 'active'),
(114, 7, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '08:00:00', '11:30:00', 30, 'active'),
-- 2 ngày trước (CURDATE - 2)
(115, 6, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:00:00', '11:30:00', 30, 'active'),
(116, 3, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:00:00', '11:30:00', 30, 'active'),
(117, 8, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:00:00', '11:30:00', 30, 'active'),
-- 1 ngày trước (CURDATE - 1)
(118, 1, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(119, 2, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(120, 3, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(121, 4, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(122, 5, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active'),
(123, 6, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:00:00', '11:30:00', 30, 'active');

-- 22 hồ sơ bệnh nhân mẫu
INSERT INTO patients (id, full_name, phone, email, date_of_birth, gender, address) VALUES
(1,  'Nguyễn Văn A',        '0912345678', 'nguyenvana@example.com',    '1992-05-14', 'Nam', 'TP. Trà Vinh'),
(2,  'Trần Thị Mai',        '0901111001', 'mai.tran@example.com',      '1990-03-12', 'Nữ',  'Phường 1, TP. Trà Vinh'),
(3,  'Lê Hoàng Nam',        '0901111002', 'nam.le@example.com',        '1985-07-20', 'Nam', 'Phường 4, TP. Trà Vinh'),
(4,  'Bé Nguyễn Gia Huy',   '0901111003', 'giahuy.nguyen@example.com', '2020-05-15', 'Nam', 'Phường 5, TP. Trà Vinh'),
(5,  'Phạm Thu Hà',         '0901111004', 'ha.pham@example.com',       '1996-11-04', 'Nữ',  'Phường 6, TP. Trà Vinh'),
(6,  'Võ Minh Tuấn',        '0901111005', 'tuan.vo@example.com',       '1994-02-18', 'Nam', 'Huyện Châu Thành, Trà Vinh'),
(7,  'Đặng Thị Lan',        '0901111006', 'lan.dang@example.com',      '1988-09-25', 'Nữ',  'Huyện Càng Long, Trà Vinh'),
(8,  'Bùi Quốc Bảo',        '0901111007', 'bao.bui@example.com',       '1982-12-01', 'Nam', 'Phường 7, TP. Trà Vinh'),
(9,  'Ngô Mỹ Linh',         '0901111008', 'linh.ngo@example.com',      '1998-06-10', 'Nữ',  'Phường 2, TP. Trà Vinh'),
(10, 'Bé Trần Bảo Ngọc',    '0901111009', 'baongoc.tran@example.com',  '2019-08-22', 'Nữ',  'Phường 3, TP. Trà Vinh'),
(11, 'Lý Thị Kim Anh',      '0901111010', 'kimanh.ly@example.com',     '1993-04-17', 'Nữ',  'Huyện Tiểu Cần, Trà Vinh'),
(12, 'Huỳnh Văn Dũng',      '0901111011', 'dung.huynh@example.com',    '1979-10-30', 'Nam', 'Phường 8, TP. Trà Vinh'),
(13, 'Phan Đức Thịnh',      '0901111012', 'thinh.phan@example.com',    '1987-01-19', 'Nam', 'Phường 9, TP. Trà Vinh'),
(14, 'Trịnh Thảo Vy',       '0901111013', 'vy.trinh@example.com',      '1999-07-08', 'Nữ',  'TP. Trà Vinh'),
(15, 'Đoàn Minh Khoa',      '0901111014', 'khoa.doan@example.com',     '1975-03-27', 'Nam', 'Huyện Cầu Ngang, Trà Vinh'),
(16, 'Bé Võ Thiên Ân',      '0901111015', 'thienan.vo@example.com',    '2021-11-11', 'Nam', 'Phường 4, TP. Trà Vinh'),
(17, 'Hồ Thị Yến Nhi',      '0901111016', 'yennhi.ho@example.com',     '1997-05-03', 'Nữ',  'Phường 1, TP. Trà Vinh'),
(18, 'Dương Tấn Phát',      '0901111017', 'phat.duong@example.com',    '1991-08-14', 'Nam', 'Huyện Trà Cú, Trà Vinh'),
(19, 'Mai Thanh Thảo',      '0901111018', 'thao.mai@example.com',      '1995-12-29', 'Nữ',  'Phường 5, TP. Trà Vinh'),
(20, 'Châu Vĩnh Khang',     '0901111019', 'khang.chau@example.com',    '1984-06-06', 'Nam', 'Thị xã Duyên Hải, Trà Vinh'),
(21, 'Tô Ngọc Hân',         '0901111020', 'han.to@example.com',        '1993-09-09', 'Nữ',  'Phường 6, TP. Trà Vinh'),
(22, 'Lâm Gia Kiệt',        '0901111021', 'kiet.lam@example.com',      '2001-02-23', 'Nam', 'Phường 7, TP. Trà Vinh');

-- 28 lịch hẹn trải đều 7 ngày (2, 3, 5, 4, 3, 7, 4), đủ 8 chuyên khoa & đủ 6 trạng thái
INSERT INTO appointments (
    appointment_code, patient_id, doctor_id, specialty_id, shift_id,
    appointment_date, slot_time, end_time,
    patient_name, patient_phone, patient_email, patient_dob, patient_gender,
    reason, status, hold_expires_at, reviewed_by, reviewed_at, doctor_notes, cancel_reason, created_at
) VALUES
-- Ngày CURDATE - 6 (2 lịch)
('HT-20261121-001', 2,  1, 1, 101, DATE_SUB(CURDATE(), INTERVAL 6 DAY), '08:00:00', '08:30:00', 'Trần Thị Mai',      '0901111001', 'mai.tran@example.com',      '1990-03-12', 'Nữ',  'Khám sức khỏe tổng quát định kỳ',          'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 6 DAY), '07:40:00'), 'Sức khỏe ổn định, tái khám sau 6 tháng.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 6 DAY), '07:30:00')),
('HT-20261121-002', 3,  2, 2, 102, DATE_SUB(CURDATE(), INTERVAL 6 DAY), '08:30:00', '09:00:00', 'Lê Hoàng Nam',      '0901111002', 'nam.le@example.com',        '1985-07-20', 'Nam', 'Đo huyết áp và kiểm tra nhịp tim',         'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 6 DAY), '08:10:00'), 'Huyết áp ổn định, duy trì chế độ ăn nhạt.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 6 DAY), '08:00:00')),

-- Ngày CURDATE - 5 (3 lịch: 2 completed, 1 cancelled)
('HT-20261122-001', 4,  6, 3, 103, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '08:00:00', '08:30:00', 'Bé Nguyễn Gia Huy', '0901111003', 'giahuy.nguyen@example.com', '2020-05-15', 'Nam', 'Bé ho nhẹ và sổ mũi 2 ngày',               'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '07:45:00'), 'Viêm mũi họng nhẹ, kê siro uống 5 ngày.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '07:35:00')),
('HT-20261122-002', 5,  5, 4, 104, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '09:00:00', '09:30:00', 'Phạm Thu Hà',       '0901111004', 'ha.pham@example.com',       '1996-11-04', 'Nữ',  'Đau rát họng, khàn tiếng kéo dài',         'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '08:30:00'), 'Viêm thanh quản cấp, hạn chế nói nhiều.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '08:20:00')),
('HT-20261122-003', 6,  1, 1, 105, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '09:30:00', '10:00:00', 'Võ Minh Tuấn',      '0901111005', 'tuan.vo@example.com',       '1994-02-18', 'Nam', 'Đau vùng thượng vị sau khi ăn',            'cancelled', NULL, NULL, NULL, NULL, 'Bệnh nhân bận công việc đột xuất xin hủy lịch.', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '08:40:00')),

-- Ngày CURDATE - 4 (5 lịch)
('HT-20261123-001', 7,  1, 1, 106, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:00:00', '08:30:00', 'Đặng Thị Lan',      '0901111006', 'lan.dang@example.com',      '1988-09-25', 'Nữ',  'Mệt mỏi, chóng mặt nhẹ buổi sáng',         'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '07:40:00'), 'Thiếu máu nhẹ, bổ sung sắt và nghỉ ngơi.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '07:30:00')),
('HT-20261123-002', 8,  2, 2, 107, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:30:00', '09:00:00', 'Bùi Quốc Bảo',      '0901111007', 'bao.bui@example.com',       '1982-12-01', 'Nam', 'Tái khám tăng huyết áp định kỳ',           'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:05:00'), 'Tiếp tục đơn thuốc cũ 30 ngày.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '07:55:00')),
('HT-20261123-003', 9,  3, 5, 108, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '09:00:00', '09:30:00', 'Ngô Mỹ Linh',       '0901111008', 'linh.ngo@example.com',      '1998-06-10', 'Nữ',  'Nổi mẩn đỏ và ngứa vùng cổ tay',           'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:35:00'), 'Viêm da tiếp xúc dị ứng, bôi kem theo chỉ định.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:25:00')),
('HT-20261123-004', 10, 6, 3, 109, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '09:30:00', '10:00:00', 'Bé Trần Bảo Ngọc',  '0901111009', 'baongoc.tran@example.com',  '2019-08-22', 'Nữ',  'Tư vấn dinh dưỡng và kiểm tra cân nặng',   'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '09:05:00'), 'Bé phát triển tốt, bổ sung thêm vitamin D.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '08:55:00')),
('HT-20261123-005', 11, 4, 6, 110, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '10:00:00', '10:30:00', 'Lý Thị Kim Anh',    '0901111010', 'kimanh.ly@example.com',     '1993-04-17', 'Nữ',  'Khám thai định kỳ tuần thứ 20',            'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '09:30:00'), 'Thai nhi phát triển bình thường.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 4 DAY), '09:15:00')),

-- Ngày CURDATE - 3 (4 lịch: 3 completed, 1 rejected)
('HT-20261124-001', 12, 1, 1, 111, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '08:00:00', '08:30:00', 'Huỳnh Văn Dũng',    '0901111011', 'dung.huynh@example.com',    '1979-10-30', 'Nam', 'Kiểm tra đường huyết và mỡ máu',           'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '07:45:00'), 'Cholesterol hơi cao, hạn chế dầu mỡ.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '07:30:00')),
('HT-20261124-002', 13, 2, 2, 112, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '09:00:00', '09:30:00', 'Phan Đức Thịnh',    '0901111012', 'thinh.phan@example.com',    '1987-01-19', 'Nam', 'Hồi hộp, tim đập nhanh khi gắng sức',      'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '08:30:00'), 'Đo ECG bình thường, giảm cà phê và ngủ đủ giấc.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '08:15:00')),
('HT-20261124-003', 14, 5, 4, 113, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '09:30:00', '10:00:00', 'Trịnh Thảo Vy',     '0901111013', 'vy.trinh@example.com',      '1999-07-08', 'Nữ',  'Nghẹt mũi kéo dài khi đổi thời tiết',      'rejected',  NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '08:50:00'), NULL, 'Bác sĩ có lịch hội chẩn đột xuất trong khung giờ này.', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '08:20:00')),
('HT-20261124-004', 15, 7, 7, 114, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '10:00:00', '10:30:00', 'Đoàn Minh Khoa',    '0901111014', 'khoa.doan@example.com',     '1975-03-27', 'Nam', 'Đau mỏi khớp gối khi lên cầu thang',       'completed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '09:30:00'), 'Thoái hóa khớp gối giai đoạn nhẹ, tập vật lý trị liệu.', NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '09:10:00')),

-- Ngày CURDATE - 2 (3 lịch: 2 confirmed, 1 expired)
('HT-20261125-001', 16, 6, 3, 115, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:30:00', '09:00:00', 'Bé Võ Thiên Ân',    '0901111015', 'thienan.vo@example.com',    '2021-11-11', 'Nam', 'Kiểm tra sức khỏe tổng quát cho bé',       'confirmed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:00:00'), NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '07:45:00')),
('HT-20261125-002', 17, 3, 5, 116, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '09:00:00', '09:30:00', 'Hồ Thị Yến Nhi',    '0901111016', 'yennhi.ho@example.com',     '1997-05-03', 'Nữ',  'Tư vấn điều trị mụn trứng cá',             'confirmed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:25:00'), NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:10:00')),
('HT-20261125-003', 18, 8, 8, 117, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '10:00:00', '10:30:00', 'Dương Tấn Phát',    '0901111017', 'phat.duong@example.com',    '1991-08-14', 'Nam', 'Mỏi mắt, kiểm tra độ cận thị',             'expired',   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '09:30:00'), NULL, NULL, NULL, 'Quá thời gian giữ chỗ chưa được xác nhận.', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:30:00')),

-- Ngày CURDATE - 1 (7 lịch: 4 confirmed, 3 pending)
('HT-20261126-001', 19, 1, 1, 118, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:00:00', '08:30:00', 'Mai Thanh Thảo',    '0901111018', 'thao.mai@example.com',      '1995-12-29', 'Nữ',  'Đau đầu nhẹ và mất ngủ vài ngày nay',      'confirmed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '07:45:00'), NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '07:30:00')),
('HT-20261126-002', 20, 1, 1, 118, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:00:00', '09:30:00', 'Châu Vĩnh Khang',   '0901111019', 'khang.chau@example.com',    '1984-06-06', 'Nam', 'Khám dạ dày, ợ chua sau bữa tối',          'pending',   DATE_ADD(NOW(), INTERVAL 60 MINUTE), NULL, NULL, NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:15:00')),
('HT-20261126-003', 21, 2, 2, 119, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:30:00', '09:00:00', 'Tô Ngọc Hân',       '0901111020', 'han.to@example.com',        '1993-09-09', 'Nữ',  'Kiểm tra tim mạch định kỳ',                'confirmed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:20:00'), NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:05:00')),
('HT-20261126-004', 22, 3, 5, 120, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:00:00', '09:30:00', 'Lâm Gia Kiệt',      '0901111021', 'kiet.lam@example.com',      '2001-02-23', 'Nam', 'Khô da và bong tróc vùng mặt',             'pending',   DATE_ADD(NOW(), INTERVAL 60 MINUTE), NULL, NULL, NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:40:00')),
('HT-20261126-005', 2,  4, 6, 121, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:30:00', '10:00:00', 'Trần Thị Mai',      '0901111001', 'mai.tran@example.com',      '1990-03-12', 'Nữ',  'Tư vấn chăm sóc sức khỏe phụ nữ định kỳ',  'confirmed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:10:00'), NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:55:00')),
('HT-20261126-006', 3,  5, 4, 122, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '10:00:00', '10:30:00', 'Lê Hoàng Nam',      '0901111002', 'nam.le@example.com',        '1985-07-20', 'Nam', 'Ù tai nhẹ bên phải',                       'confirmed', NULL, 1, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:30:00'), NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:15:00')),
('HT-20261126-007', 4,  6, 3, 123, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '10:30:00', '11:00:00', 'Bé Nguyễn Gia Huy', '0901111003', 'giahuy.nguyen@example.com', '2020-05-15', 'Nam', 'Tái khám tai mũi họng cho bé',             'pending',   DATE_ADD(NOW(), INTERVAL 60 MINUTE), NULL, NULL, NULL, NULL, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:50:00')),

-- Hôm nay CURDATE (4 lịch: 2 confirmed, 2 pending)
('HT-20261029-001', 1,  1, 1, 1,   CURDATE(),                           '08:00:00', '08:30:00', 'Nguyễn Văn A',      '0912345678', 'nguyenvana@example.com',    '1992-05-14', 'Nam', 'Khám tổng quát định kỳ và kiểm tra huyết áp.', 'confirmed', NULL, 1, TIMESTAMP(CURDATE(), '07:40:00'), 'Bệnh nhân có tiền sử huyết áp cao nhẹ.', NULL, TIMESTAMP(CURDATE(), '07:30:00')),
('HT-20261127-002', 5,  2, 2, 3,   CURDATE(),                           '08:30:00', '09:00:00', 'Phạm Thu Hà',       '0901111004', 'ha.pham@example.com',       '1996-11-04', 'Nữ',  'Đo điện tâm đồ kiểm tra sức khỏe',         'confirmed', NULL, 1, TIMESTAMP(CURDATE(), '08:05:00'), NULL, NULL, TIMESTAMP(CURDATE(), '07:50:00')),
('HT-20261127-003', 6,  6, 3, 7,   CURDATE(),                           '09:00:00', '09:30:00', 'Võ Minh Tuấn',      '0901111005', 'tuan.vo@example.com',       '1994-02-18', 'Nam', 'Đưa bé đi khám sốt nhẹ và biếng ăn',       'pending',   DATE_ADD(NOW(), INTERVAL 60 MINUTE), NULL, NULL, NULL, NULL, TIMESTAMP(CURDATE(), '08:20:00')),
('HT-20261127-004', 7,  5, 4, 6,   CURDATE(),                           '09:30:00', '10:00:00', 'Đặng Thị Lan',      '0901111006', 'lan.dang@example.com',      '1988-09-25', 'Nữ',  'Khám viêm xoang tái phát',                 'pending',   DATE_ADD(NOW(), INTERVAL 60 MINUTE), NULL, NULL, NULL, NULL, TIMESTAMP(CURDATE(), '08:45:00'));

-- Đồng bộ cờ is_demo cho ca trực khớp lịch tuần
SET SQL_SAFE_UPDATES = 0;

UPDATE doctor_shifts shift
JOIN doctor_weekly_schedules schedule
    ON schedule.doctor_id = shift.doctor_id
   AND schedule.weekday = WEEKDAY(shift.shift_date)
   AND schedule.start_time = shift.start_time
   AND schedule.end_time = shift.end_time
   AND schedule.slot_duration = shift.slot_duration
   AND schedule.is_demo = 1
   AND shift.created_at >= schedule.created_at
SET shift.is_demo = 1;

SET SQL_SAFE_UPDATES = 1;

-- Kiểm tra nhanh kết quả sau khi chạy
SELECT COUNT(*) AS tong_benh_nhan FROM patients;
SELECT status, COUNT(*) AS so_luong FROM appointments GROUP BY status;
SELECT appointment_date, COUNT(*) AS so_lich FROM appointments GROUP BY appointment_date ORDER BY appointment_date;

SELECT VERSION();

UPDATE appointment_email_outbox
SET next_attempt_at = NOW()
WHERE status = 'retry';

