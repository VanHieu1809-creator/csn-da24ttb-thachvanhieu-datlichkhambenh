const { pool } = require('../config/db');
const { sendAppointmentCreatedEmail, formatDoctorDisplay } = require('../services/emailService');
const { expirePendingHolds } = require('../services/appointmentHoldService');
const bookingController = require('./bookingController');
const {
    getBookingWindow,
    getScheduleIntervals,
    isDateString,
    listDates,
    loadScheduleContext
} = require('../services/doctorScheduleService');

function timeToMinutes(timeStr) {
    const parts = timeStr.split(':').map(Number);
    return parts[0] * 60 + parts[1];
}

function minutesToTime(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`;
}

function createSlots(shifts, bookedIntervals, date, today, nowMinutes) {
    const slots = [];
    for (const shift of shifts) {
        const startM = timeToMinutes(String(shift.start_time));
        const endM = timeToMinutes(String(shift.end_time));
        const step = Number(shift.slot_duration) || 30;

        for (let m = startM; m + step <= endM; m += step) {
            const startTime = minutesToTime(m);
            if (date === today && m <= nowMinutes) continue;
            const endTime = minutesToTime(m + step);
            slots.push({
                shift_id: shift.id || null,
                slot_time: startTime,
                end_time: endTime,
                label: `${startTime.slice(0, 5)} - ${endTime.slice(0, 5)}`,
                is_booked: bookedIntervals.some(interval => m < interval.end && m + step > interval.start)
            });
        }
    }
    return slots;
}

function normalizeDegree(degree) {
    const mapDegree = {
        'Bác sĩ Chuyên khoa II': 'BS.CKII',
        'Bác sĩ Chuyên khoa I': 'BS.CKI',
        'Thạc sĩ Bác sĩ': 'ThS.BS',
        'Tiến sĩ Bác sĩ': 'TS.BS',
        'Bác sĩ CKI': 'BS.CKI',
        'Bác sĩ CKII': 'BS.CKII'
    };
    return mapDegree[degree] || degree || 'BS.';
}

function cleanDoctorFullName(fullName) {
    return String(fullName || '').replace(/^(BS\.CKII|BS\.CKI|ThS\.BS|TS\.BS|PGS\.TS|BS)\s+/i, '').trim();
}

// 1. Lấy danh sách chuyên khoa đang hoạt động
async function getSpecialties(req, res) {
    try {
        const [rows] = await pool.execute(
            `SELECT s.id, s.name, s.code, s.description, s.icon_name, COUNT(d.id) AS doctor_count
             FROM specialties s
             LEFT JOIN doctors d ON s.id = d.specialty_id AND d.is_active = 1
             WHERE s.is_active = 1
             GROUP BY s.id ORDER BY s.id ASC`
        );
        return res.json({ success: true, data: rows });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Không thể tải danh sách chuyên khoa.' });
    }
}

// 2. Lấy danh sách bác sĩ công khai kèm lịch trực
async function getPublicDoctors(req, res) {
    try {
        const { specialty_id } = req.query;
        let query = `
            SELECT d.id, d.specialty_id, d.degree, d.phone, d.bio, d.room_number, d.experience_years,
                   u.full_name, u.email, s.name AS specialty_name
            FROM doctors d
            JOIN users u ON d.user_id = u.id
            JOIN specialties s ON d.specialty_id = s.id
            WHERE d.is_active = 1 AND u.is_active = 1 AND s.is_active = 1
        `;
        const params = [];
        if (specialty_id && specialty_id !== 'all') {
            query += ' AND d.specialty_id = ?';
            params.push(Number(specialty_id));
        }
        query += ' ORDER BY d.id ASC';
        const [doctors] = await pool.execute(query, params);

        const [shifts] = await pool.execute(
            `SELECT doctor_id, shift_date, start_time, end_time
             FROM doctor_shifts
             WHERE status = 'active' AND shift_date >= CURDATE()
             ORDER BY shift_date ASC, start_time ASC`
        );

        const data = doctors.map(doc => {
            const shortDeg = normalizeDegree(doc.degree);
            const pureName = cleanDoctorFullName(doc.full_name);
            const docShifts = shifts.filter(s => s.doctor_id === doc.id);
            return {
                ...doc,
                degree: shortDeg,
                full_name: pureName,
                display_name: `${shortDeg} ${pureName}`,
                room_number: doc.room_number.replace(/^P\./, 'Phòng ').replace(' - ', ' – '),
                upcoming_shifts: docShifts.slice(0, 5),
                nearest_shift: docShifts.length > 0 ? docShifts[0] : null
            };
        });

        return res.json({ success: true, data });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Không thể tải danh sách bác sĩ.' });
    }
}

// 3. Lấy ngày khả dụng từ ca trực, lịch tuần và ngoại lệ trong cửa sổ đặt lịch.
async function getDoctorAvailableDates(req, res) {
    let connection;
    try {
        connection = await pool.getConnection();
        await expirePendingHolds(connection);
        const doctorId = Number(req.params.doctorId);
        if (!Number.isInteger(doctorId) || doctorId < 1) {
            return res.status(400).json({ success: false, message: 'Mã bác sĩ không hợp lệ.' });
        }

        const window = await getBookingWindow(connection);
        const context = await loadScheduleContext(connection, doctorId, window.startDate, window.endDate);
        if (!context) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bác sĩ đang hoạt động.' });
        }

        const [appointments] = await connection.execute(
            `SELECT a.appointment_date, a.slot_time, a.end_time
             FROM appointments a
             JOIN doctors booked_doctor ON booked_doctor.id = a.doctor_id
             JOIN doctors selected_doctor ON selected_doctor.id = ?
             WHERE (a.doctor_id = ? OR booked_doctor.room_number = selected_doctor.room_number)
               AND a.appointment_date BETWEEN ? AND ?
               AND (a.status IN ('confirmed', 'completed')
                    OR (a.status = 'pending' AND a.hold_expires_at > NOW()))`,
            [doctorId, doctorId, window.startDate, window.endDate]
        );
        const bookedByDate = new Map();
        for (const appointment of appointments) {
            const date = String(appointment.appointment_date).slice(0, 10);
            if (!bookedByDate.has(date)) bookedByDate.set(date, []);
            bookedByDate.get(date).push({
                start: timeToMinutes(String(appointment.slot_time)),
                end: timeToMinutes(String(appointment.end_time))
            });
        }

        const [[dbNow]] = await connection.execute('SELECT CURTIME() AS now_time');
        const todayNowMinutes = timeToMinutes(String(dbNow.now_time));
        const dates = listDates(window.startDate, window.endDate).filter(date => {
            const shifts = getScheduleIntervals(context, date);
            const slots = createSlots(
                shifts,
                bookedByDate.get(date) || [],
                date,
                window.startDate,
                todayNowMinutes
            );
            return slots.some(slot => !slot.is_booked);
        });
        const scheduleSource = dates.some(date =>
            getScheduleIntervals(context, date).some(interval => Number(interval.is_demo) === 1)
        ) ? 'demo' : 'clinic';
        return res.json({
            success: true,
            data: dates,
            booking_window_start: window.startDate,
            booking_window_end: window.endDate,
            timezone: '+07:00',
            schedule_source: scheduleSource
        });
    } catch (error) {
        console.error('Không thể tải ngày khám:', error.message);
        return res.status(500).json({ success: false, message: 'Không thể tải ngày khám.' });
    } finally {
        if (connection) connection.release();
    }
}

// 4. Lấy các khung giờ khám trong ngày (Đánh dấu rõ slot đã đặt).
async function getDoctorAvailableSlots(req, res) {
    let connection;
    try {
        connection = await pool.getConnection();
        await expirePendingHolds(connection);
        const doctorId = Number(req.params.doctorId);
        const { date } = req.query;

        if (!Number.isInteger(doctorId) || doctorId < 1 || !isDateString(date)) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bác sĩ hoặc ngày khám.' });
        }

        const window = await getBookingWindow(connection);
        if (date < window.startDate || date > window.endDate) {
            return res.status(400).json({ success: false, message: 'Ngày khám nằm ngoài thời gian đặt lịch.' });
        }

        const context = await loadScheduleContext(connection, doctorId, date, date);
        if (!context) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bác sĩ đang hoạt động.' });
        }
        const [appointments] = await connection.execute(
            `SELECT a.slot_time, a.end_time FROM appointments a
             JOIN doctors booked_doctor ON booked_doctor.id = a.doctor_id
             JOIN doctors selected_doctor ON selected_doctor.id = ?
             WHERE (a.doctor_id = ? OR booked_doctor.room_number = selected_doctor.room_number)
               AND a.appointment_date = ?
               AND (a.status IN ('confirmed', 'completed')
                    OR (a.status = 'pending' AND a.hold_expires_at > NOW()))`,
            [doctorId, doctorId, date]
        );
        const bookedIntervals = appointments.map(row => ({
            start: timeToMinutes(String(row.slot_time)),
            end: timeToMinutes(String(row.end_time))
        }));
        const [[dbNow]] = await connection.execute('SELECT CURTIME() AS now_time');
        const intervals = getScheduleIntervals(context, date);
        const slots = createSlots(
            intervals,
            bookedIntervals,
            date,
            window.startDate,
            timeToMinutes(String(dbNow.now_time))
        );
        const scheduleSource = intervals.some(interval => Number(interval.is_demo) === 1) ? 'demo' : 'clinic';
        return res.json({
            success: true,
            data: slots,
            booking_window_start: window.startDate,
            booking_window_end: window.endDate,
            timezone: '+07:00',
            schedule_source: scheduleSource
        });
    } catch (error) {
        console.error('Không thể tải khung giờ khám:', error.message);
        return res.status(500).json({ success: false, message: 'Không thể tải khung giờ khám.' });
    } finally {
        if (connection) connection.release();
    }
}

// 6. Tra cứu lịch hẹn (Bảo mật 2 lớp: Mã lịch hẹn + SĐT/Email)
async function lookupAppointment(req, res) {
    try {
        const { appointment_code, verifier } = req.body;
        if (!appointment_code || !verifier) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ Mã lịch hẹn và Số điện thoại.' });
        }

        const [rows] = await pool.execute(
            `SELECT a.*, d.degree AS doctor_degree, d.room_number, u.full_name AS doctor_name, s.name AS specialty_name
             FROM appointments a 
             JOIN doctors d ON a.doctor_id = d.id 
             JOIN users u ON d.user_id = u.id 
             JOIN specialties s ON a.specialty_id = s.id
             WHERE a.appointment_code = ? AND (a.patient_phone = ? OR LOWER(a.patient_email) = ?) LIMIT 1`,
            [appointment_code.trim().toUpperCase(), verifier.trim(), verifier.trim().toLowerCase()]
        );
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lịch hẹn khớp với Mã lịch hẹn và Số điện thoại đã nhập.'
            });
        }

        const item = rows[0];
        item.doctor_degree = normalizeDegree(item.doctor_degree);
        item.doctor_name = cleanDoctorFullName(item.doctor_name);
        item.room_number = item.room_number.replace(/^P\./, 'Phòng ').replace(' - ', ' – ');

        return res.json({ success: true, data: item });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi tra cứu lịch hẹn.' });
    }
}

// 7. Bệnh nhân hủy lịch hẹn
async function cancelAppointmentByPatient(req, res) {
    let connection;
    let transactionStarted = false;
    try {
        const { appointment_code, verifier, cancel_reason } = req.body;
        if (typeof appointment_code !== 'string' || typeof verifier !== 'string' || !appointment_code.trim() || !verifier.trim()) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập mã lịch hẹn và thông tin xác minh.' });
        }
        connection = await pool.getConnection();
        await connection.beginTransaction();
        transactionStarted = true;
        const [rows] = await connection.execute(
            `SELECT id, status FROM appointments
             WHERE appointment_code = ? AND (patient_phone = ? OR LOWER(patient_email) = ?)
             LIMIT 1 FOR UPDATE`,
            [appointment_code.trim().toUpperCase(), verifier.trim(), verifier.trim().toLowerCase()]
        );
        if (!rows.length) {
            await connection.rollback();
            transactionStarted = false;
            return res.status(404).json({ success: false, message: 'Thông tin xác minh không chính xác.' });
        }

        const appt = rows[0];
        await expirePendingHolds(connection, appt.id);
        const [[currentAppointment]] = await connection.execute(
            'SELECT status FROM appointments WHERE id = ? FOR UPDATE',
            [appt.id]
        );
        if (!['pending', 'confirmed'].includes(currentAppointment.status)) {
            await connection.rollback();
            transactionStarted = false;
            return res.status(400).json({ success: false, message: 'Yêu cầu này đã được xử lý hoặc không còn có thể hủy.' });
        }
        await connection.execute(
            `UPDATE appointments SET status = 'cancelled', cancel_reason = ?
             WHERE id = ? AND status IN ('pending', 'confirmed')`,
            [String(cancel_reason || 'Bệnh nhân chủ động hủy trực tuyến').slice(0, 255), appt.id]
        );
        await connection.commit();
        transactionStarted = false;
        return res.json({ success: true, message: 'Đã hủy lịch hẹn thành công.' });
    } catch (error) {
        if (connection && transactionStarted) await connection.rollback();
        return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi hủy lịch hẹn.' });
    } finally {
        if (connection) connection.release();
    }
}

// 8. Gửi biểu mẫu Liên hệ
async function submitContactForm(req, res) {
    try {
        const { full_name, phone, email, subject, message } = req.body;
        if (!full_name || !phone || !message) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập Họ tên, Số điện thoại và Nội dung liên hệ.' });
        }

        if (email && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(String(email).trim())) {
            return res.status(400).json({ success: false, message: 'Địa chỉ email không đúng định dạng.' });
        }

        await pool.execute(
            'INSERT INTO contact_messages (full_name, phone, email, subject, message) VALUES (?, ?, ?, ?, ?)',
            [full_name.trim(), phone.trim(), email ? email.trim() : null, subject ? subject.trim() : null, message.trim()]
        );

        return res.status(201).json({
            success: true,
            message: 'Cảm ơn bạn! Phòng khám Đa khoa Hiếu Tâm đã ghi nhận thông tin liên hệ và sẽ phản hồi sớm nhất.'
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Không thể gửi biểu mẫu liên hệ lúc này.' });
    }
}

module.exports = {
    getSpecialties, getPublicDoctors, getDoctorAvailableDates, getDoctorAvailableSlots,
    lookupAppointment, cancelAppointmentByPatient, submitContactForm
};