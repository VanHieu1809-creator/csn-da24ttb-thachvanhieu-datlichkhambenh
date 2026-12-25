const nodemailer = require('nodemailer');

const CLINIC_ADDRESS = 'Số 126 Nguyễn Thiện Thành, Phường Hòa Thuận, tỉnh Vĩnh Long (Phòng khám Đa khoa Hiếu Tâm)';
const CONFIRMED_CLINIC_ADDRESS = 'Số 126 Nguyễn Thiện Thành, Phường Hòa Thuận, tỉnh Vĩnh Long';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDoctorDisplay(degree, fullName) {
    const cleanName = String(fullName || '').replace(/^(BS\.CKII|BS\.CKI|ThS\.BS|TS\.BS|PGS\.TS|BS)\s+/i, '').trim();
    const mapDegree = {
        'Bác sĩ Chuyên khoa II': 'BS.CKII',
        'Bác sĩ Chuyên khoa I': 'BS.CKI',
        'Thạc sĩ Bác sĩ': 'ThS.BS',
        'Tiến sĩ Bác sĩ': 'TS.BS',
        'Bác sĩ CKI': 'BS.CKI',
        'Bác sĩ CKII': 'BS.CKII'
    };
    return `${mapDegree[degree] || degree || 'BS.'} ${cleanName}`.trim();
}

function createTransporter() {
    if (!process.env.SMTP_USER?.trim() || !process.env.SMTP_PASS?.trim()) {
        const error = new Error('SMTP_USER và SMTP_PASS chưa được cấu hình.');
        error.code = 'SMTP_NOT_CONFIGURED';
        throw error;
    }

    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER.trim(),
            pass: process.env.SMTP_PASS.trim()
        },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 30000
    });
}

function formatClinicDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
    if (!match) return String(value || '');
    return `${match[3]}/${match[2]}/${match[1]}`;
}

function emailContent(eventType, appointment) {
    const doctor = formatDoctorDisplay(appointment.doctor_degree, appointment.doctor_name);
    const appointmentDate = formatClinicDate(appointment.appointment_date);
    const time = `${String(appointment.slot_time).slice(0, 5)}–${String(appointment.end_time).slice(0, 5)}`;
    const isReceived = eventType === 'received';
    const isConfirmed = eventType === 'confirmed';
    const rejectionReason = appointment.cancel_reason || 'Khung giờ không còn khả dụng.';
    const message = isReceived
        ? 'Yêu cầu đặt lịch của bạn đã được ghi nhận và đang chờ phòng khám kiểm tra.'
        : isConfirmed
            ? 'Lịch hẹn của bạn đã được phòng khám xác nhận. Cảm ơn bạn đã tin tưởng Hiếu Tâm Clinic.'
            : `Yêu cầu đặt lịch của bạn chưa được xác nhận. Lý do: ${rejectionReason} Vui lòng chọn một khung giờ khác.`;
    const status = isReceived ? 'Chờ xác nhận' : isConfirmed ? 'Đã xác nhận' : 'Bị từ chối';
    const statusColor = isReceived ? '#92400e' : isConfirmed ? '#0f5132' : '#991b1b';
    const badgeBackground = isReceived ? '#fef3c7' : isConfirmed ? '#e6f4ef' : '#fee2e2';
    const badgeBorder = isReceived ? '#fde68a' : isConfirmed ? '#b7e4d4' : '#fecaca';
    const accentColor = isReceived ? '#d97706' : isConfirmed ? '#148868' : '#dc2626';
    const details = [
        ['Mã lịch hẹn', appointment.appointment_code, true],
        ['Trạng thái', isReceived ? 'Chờ duyệt' : status, false],
        ['Chuyên khoa', appointment.specialty_name, false],
        ['Bác sĩ phụ trách', doctor, false],
        ['Thời gian khám', `${appointmentDate} · ${time}`, false],
        ['Phòng khám', appointment.room_number, false],
        ['Địa chỉ', isConfirmed ? CONFIRMED_CLINIC_ADDRESS : CLINIC_ADDRESS, false]
    ];
    if (!isReceived && !isConfirmed) details.push(['Lý do', rejectionReason, false]);
    const detailRows = details.map(([label, value, isCode], index) => `
        <tr>
            <td style="padding:11px 12px 11px 0;border-bottom:${index === details.length - 1 ? '0' : '1px solid #eef2f5'};color:#64748b;font-size:13px;line-height:1.55;vertical-align:top;">${escapeHtml(label)}</td>
            <td style="padding:11px 0 11px 12px;border-bottom:${index === details.length - 1 ? '0' : '1px solid #eef2f5'};color:${label === 'Trạng thái' ? statusColor : '#1e293b'};font-size:13px;line-height:1.55;text-align:right;vertical-align:top;word-break:break-word;">${isCode ? `<strong>${escapeHtml(value)}</strong>` : label === 'Trạng thái' ? `<strong>${escapeHtml(value)}</strong>` : escapeHtml(value || '—')}</td>
        </tr>
    `).join('');
    const demoNote = appointment.schedule_source === 'demo'
        ? 'Lưu ý: Đây là lịch DEMO, chỉ dùng minh họa và không phải lịch thật đã được phòng khám xác nhận.'
        : '';
    const detailText = details.map(([label, value]) => `${label}: ${value || '—'}`).join('\n');
    return {
        subject: isReceived
            ? `[Hiếu Tâm] Đã tiếp nhận yêu cầu #${appointment.appointment_code}`
            : isConfirmed
                ? `[Hiếu Tâm] Lịch hẹn #${appointment.appointment_code} đã được xác nhận`
                : `[Hiếu Tâm] Cập nhật yêu cầu đặt lịch #${appointment.appointment_code}`,
        text: `Xin chào ${appointment.patient_name},\n\n${message}\n\n${detailText}${demoNote ? `\n\n${demoNote}` : ''}`,
        heading: isReceived
            ? 'Đã tiếp nhận yêu cầu đặt lịch'
            : isConfirmed
                ? 'Lịch hẹn đã được xác nhận'
                : 'Yêu cầu đặt lịch bị từ chối',
        message,
        detailRows,
        demoNote,
        status,
        statusColor,
        badgeBackground,
        badgeBorder,
        accentColor
    };
}

function confirmedEmailHtml(appointment, content) {
    const appointmentDate = formatClinicDate(appointment.appointment_date);
    const time = `${String(appointment.slot_time).slice(0, 5)}–${String(appointment.end_time).slice(0, 5)}`;
    const informationRows = [
        ['Trạng thái', content.status, true],
        ['Chuyên khoa', appointment.specialty_name, false],
        ['Bác sĩ phụ trách', formatDoctorDisplay(appointment.doctor_degree, appointment.doctor_name), false],
        ['Thời gian', `${appointmentDate} · ${time}`, false],
        ['Phòng khám', appointment.room_number, false]
    ].map(([label, value, isStatus], index, rows) => `
        <tr>
            <td style="width:42%;padding:12px 8px 12px 0;border-bottom:${index === rows.length - 1 ? '0' : '1px solid #E4EBE7'};color:#647670;font-size:13px;line-height:1.5;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td>
            <td style="width:58%;padding:12px 0 12px 8px;border-bottom:${index === rows.length - 1 ? '0' : '1px solid #E4EBE7'};color:${isStatus ? '#148868' : '#1B4338'};font-size:13px;font-weight:${isStatus ? '700' : '600'};line-height:1.5;text-align:right;vertical-align:top;word-break:break-word;">${escapeHtml(value || '—')}</td>
        </tr>
    `).join('');
    const demoNote = content.demoNote
        ? `<p style="margin:10px 0 0;color:#647670;font-size:11px;line-height:1.6;">${escapeHtml(content.demoNote)}</p>`
        : '';

    return `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0;padding:24px 12px;background:#F4F8F6;border-collapse:collapse;font-family:Arial,'Be Vietnam Pro',sans-serif;color:#1B4338;">
            <tr>
                <td align="center" style="padding:0;">
                    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border:1px solid #E4EBE7;border-radius:10px;background:#ffffff;border-collapse:separate;border-spacing:0;overflow:hidden;">
                        <tr>
                            <td style="padding:20px 24px;border-bottom:1px solid #E4EBE7;background:#ffffff;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                                    <tr>
                                        <td style="padding:0;vertical-align:middle;">
                                            <div style="color:#245C4D;font-size:15px;font-weight:700;letter-spacing:0.3px;line-height:1.5;">HIẾU TÂM CLINIC</div>
                                            <div style="color:#647670;font-size:12px;line-height:1.6;">Phòng khám Đa khoa Hiếu Tâm</div>
                                        </td>
                                        <td align="right" style="padding:0 0 0 12px;vertical-align:middle;">
                                            <span style="display:inline-block;padding:7px 11px;border:1px solid #DCEBE4;border-radius:20px;background:#EAF5F0;color:#1B4338;font-size:12px;font-weight:700;line-height:1.3;white-space:nowrap;">&#10003; Đã xác nhận</span>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                        <tr>
                            <td style="padding:26px 24px 28px;">
                                <h1 style="margin:0 0 16px;color:#1B4338;font-size:21px;font-weight:700;line-height:1.4;">Lịch hẹn đã được xác nhận</h1>
                                <p style="margin:0 0 10px;color:#334155;font-size:14px;line-height:1.7;">Xin chào <strong>${escapeHtml(appointment.patient_name)}</strong>,</p>
                                <p style="margin:0 0 22px;color:#475569;font-size:14px;line-height:1.7;">${escapeHtml(content.message)}</p>

                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 18px;border:1px solid #E4EBE7;border-radius:8px;background:#F4F8F6;border-collapse:separate;border-spacing:0;">
                                    <tr>
                                        <td style="padding:15px 17px 16px;">
                                            <div style="margin:0 0 5px;color:#647670;font-size:10px;font-weight:700;letter-spacing:1px;line-height:1.4;">MÃ LỊCH HẸN</div>
                                            <div style="color:#245C4D;font-size:20px;font-weight:700;letter-spacing:0.2px;line-height:1.4;word-break:break-word;">${escapeHtml(appointment.appointment_code)}</div>
                                        </td>
                                    </tr>
                                </table>

                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:1px solid #E4EBE7;border-radius:8px;background:#ffffff;border-collapse:separate;border-spacing:0;">
                                    <tr>
                                        <td style="padding:16px 16px 4px;">
                                            <h2 style="margin:0;color:#1B4338;font-size:15px;font-weight:700;line-height:1.5;">Thông tin lịch khám</h2>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:0 16px;">
                                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                                                ${informationRows}
                                                <tr>
                                                    <td colspan="2" style="padding:12px 0 15px;border-top:1px solid #E4EBE7;vertical-align:top;">
                                                        <div style="margin:0 0 5px;color:#647670;font-size:13px;line-height:1.5;">Địa chỉ phòng khám</div>
                                                        <div style="color:#245C4D !important;font-size:13px;font-weight:700;line-height:1.6;text-decoration:none !important;word-break:break-word;-webkit-text-size-adjust:100%;" x-apple-data-detectors="false">${escapeHtml(CONFIRMED_CLINIC_ADDRESS)}</div>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                </table>

                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:18px 0 0;border:1px solid #DCEBE4;border-radius:8px;background:#EAF5F0;border-collapse:separate;border-spacing:0;">
                                    <tr>
                                        <td style="padding:15px 17px;">
                                            <div style="margin:0 0 4px;color:#1B4338;font-size:13px;font-weight:700;line-height:1.5;">Một lưu ý nhỏ</div>
                                            <div style="color:#475569;font-size:13px;line-height:1.65;">Vui lòng đến trước giờ hẹn khoảng 10 phút để hoàn tất thủ tục tiếp nhận.</div>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                        <tr>
                            <td align="center" style="padding:19px 24px 20px;background:#FAF9F5;">
                                <p style="margin:0 0 5px;color:#647670;font-size:12px;line-height:1.6;">Trân trọng cảm ơn bạn đã lựa chọn</p>
                                <p style="margin:0 0 8px;color:#245C4D;font-size:13px;font-weight:700;letter-spacing:0.4px;line-height:1.5;">HIẾU TÂM CLINIC</p>
                                <p style="margin:0;color:#647670;font-size:11px;line-height:1.6;">© 2026 Phòng khám Đa khoa Hiếu Tâm</p>
                                <p style="margin:4px 0 0;color:#94a3b8;font-size:10px;line-height:1.5;">Đây là email tự động, vui lòng không trả lời trực tiếp.</p>
                                ${demoNote}
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    `;
}

function receivedEmailHtml(appointment, content) {
    const appointmentDate = formatClinicDate(appointment.appointment_date);
    const time = `${String(appointment.slot_time).slice(0, 5)}–${String(appointment.end_time).slice(0, 5)}`;
    const informationRows = [
        ['Trạng thái', 'Chờ duyệt', true],
        ['Chuyên khoa', appointment.specialty_name, false],
        ['Bác sĩ phụ trách', formatDoctorDisplay(appointment.doctor_degree, appointment.doctor_name), false],
        ['Thời gian', `${appointmentDate} · ${time}`, false],
        ['Phòng khám', appointment.room_number, false]
    ].map(([label, value, isStatus], index, rows) => `
        <tr>
            <td style="width:42%;padding:12px 8px 12px 0;border-bottom:${index === rows.length - 1 ? '0' : '1px solid #E4EBE7'};color:#647670;font-size:13px;line-height:1.5;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td>
            <td style="width:58%;padding:12px 0 12px 8px;border-bottom:${index === rows.length - 1 ? '0' : '1px solid #E4EBE7'};color:${isStatus ? '#B45309' : '#1B4338'};font-size:13px;font-weight:${isStatus ? '700' : '600'};line-height:1.5;text-align:right;vertical-align:top;word-break:break-word;">${escapeHtml(value || '—')}</td>
        </tr>
    `).join('');
    const demoNote = content.demoNote
        ? `<p style="margin:10px 0 0;color:#647670;font-size:11px;line-height:1.6;">${escapeHtml(content.demoNote)}</p>`
        : '';

    return `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0;padding:24px 12px;background:#F4F8F6;border-collapse:collapse;font-family:Arial,'Be Vietnam Pro',sans-serif;color:#1B4338;">
            <tr>
                <td align="center" style="padding:0;">
                    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border:1px solid #E4EBE7;border-radius:10px;background:#ffffff;border-collapse:separate;border-spacing:0;overflow:hidden;">
                        <tr>
                            <td style="padding:20px 24px;border-bottom:1px solid #E4EBE7;background:#ffffff;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                                    <tr>
                                        <td style="padding:0;vertical-align:middle;">
                                            <div style="color:#245C4D;font-size:15px;font-weight:700;letter-spacing:0.3px;line-height:1.5;">HIẾU TÂM CLINIC</div>
                                            <div style="color:#647670;font-size:12px;line-height:1.6;">Phòng khám Đa khoa Hiếu Tâm</div>
                                        </td>
                                        <td align="right" style="padding:0 0 0 12px;vertical-align:middle;">
                                            <span style="display:inline-block;padding:7px 11px;border:1px solid #FDE68A;border-radius:20px;background:#FEF3C7;color:#B45309;font-size:12px;font-weight:700;line-height:1.3;white-space:nowrap;">Chờ xác nhận</span>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                        <tr>
                            <td style="padding:26px 24px 28px;">
                                <h1 style="margin:0 0 16px;color:#1B4338;font-size:21px;font-weight:700;line-height:1.4;">${escapeHtml(content.heading)}</h1>
                                <p style="margin:0 0 10px;color:#334155;font-size:14px;line-height:1.7;">Xin chào <strong>${escapeHtml(appointment.patient_name)}</strong>,</p>
                                <p style="margin:0 0 22px;color:#475569;font-size:14px;line-height:1.7;">${escapeHtml(content.message)}</p>

                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 18px;border:1px solid #E4EBE7;border-radius:8px;background:#F4F8F6;border-collapse:separate;border-spacing:0;">
                                    <tr>
                                        <td style="padding:15px 17px 16px;">
                                            <div style="margin:0 0 5px;color:#647670;font-size:10px;font-weight:700;letter-spacing:1px;line-height:1.4;">MÃ LỊCH HẸN</div>
                                            <div style="color:#245C4D;font-size:20px;font-weight:700;letter-spacing:0.2px;line-height:1.4;word-break:break-word;">${escapeHtml(appointment.appointment_code)}</div>
                                        </td>
                                    </tr>
                                </table>

                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:1px solid #E4EBE7;border-radius:8px;background:#ffffff;border-collapse:separate;border-spacing:0;">
                                    <tr>
                                        <td style="padding:16px 16px 4px;">
                                            <h2 style="margin:0;color:#1B4338;font-size:15px;font-weight:700;line-height:1.5;">Thông tin lịch khám</h2>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:0 16px;">
                                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                                                ${informationRows}
                                                <tr>
                                                    <td colspan="2" style="padding:12px 0 15px;border-top:1px solid #E4EBE7;vertical-align:top;">
                                                        <div style="margin:0 0 5px;color:#647670;font-size:13px;line-height:1.5;">Địa chỉ phòng khám</div>
                                                        <div style="color:#245C4D !important;font-size:13px;font-weight:700;line-height:1.6;text-decoration:none !important;word-break:break-word;-webkit-text-size-adjust:100%;" x-apple-data-detectors="false">${escapeHtml(CONFIRMED_CLINIC_ADDRESS)}</div>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                </table>

                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:18px 0 0;border:1px solid #FDE68A;border-radius:8px;background:#FFFBEB;border-collapse:separate;border-spacing:0;">
                                    <tr>
                                        <td style="padding:15px 17px;">
                                            <div style="margin:0 0 4px;color:#92400E;font-size:13px;font-weight:700;line-height:1.5;">Một lưu ý nhỏ</div>
                                            <div style="color:#78350F;font-size:13px;line-height:1.65;">Yêu cầu của bạn đang được bộ phận lễ tân kiểm tra. Hệ thống sẽ gửi email thông báo ngay khi lịch hẹn được xác nhận.</div>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                        <tr>
                            <td align="center" style="padding:19px 24px 20px;background:#FAF9F5;">
                                <p style="margin:0 0 5px;color:#647670;font-size:12px;line-height:1.6;">Trân trọng cảm ơn bạn đã lựa chọn</p>
                                <p style="margin:0 0 8px;color:#245C4D;font-size:13px;font-weight:700;letter-spacing:0.4px;line-height:1.5;">HIẾU TÂM CLINIC</p>
                                <p style="margin:0;color:#647670;font-size:11px;line-height:1.6;">© 2026 Phòng khám Đa khoa Hiếu Tâm</p>
                                <p style="margin:4px 0 0;color:#94a3b8;font-size:10px;line-height:1.5;">Đây là email tự động, vui lòng không trả lời trực tiếp.</p>
                                ${demoNote}
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    `;
}

async function sendAppointmentEmail(eventType, appointment, outboxId) {
    const transporter = createTransporter();
    const content = emailContent(eventType, appointment);
    const from = process.env.SMTP_FROM || `"Phòng khám Đa khoa Hiếu Tâm" <${process.env.SMTP_USER}>`;
    const messageId = `<appointment-${appointment.id}-${eventType}-${outboxId}@hieutam.vn>`;
    const html = eventType === 'confirmed'
        ? confirmedEmailHtml(appointment, content)
        : eventType === 'received'
            ? receivedEmailHtml(appointment, content)
            : `
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0;padding:24px 12px;background:#f3f5f7;border-collapse:collapse;font-family:Arial,'Be Vietnam Pro',sans-serif;color:#1e293b;">
                <tr>
                    <td align="center" style="padding:0;">
                        <table role="presentation" width="580" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:580px;border:1px solid #e2e8f0;border-radius:8px;background:#ffffff;border-collapse:separate;border-spacing:0;overflow:hidden;">
                            <tr><td style="height:4px;background:${content.accentColor};font-size:0;line-height:0;">&nbsp;</td></tr>
                            <tr>
                                <td style="padding:22px 24px;border-bottom:1px solid #eef2f5;">
                                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                                        <tr>
                                            <td style="padding:0;vertical-align:middle;">
                                                <div style="color:#0f3d32;font-size:15px;font-weight:700;letter-spacing:0.3px;line-height:1.5;">HIẾU TÂM CLINIC</div>
                                                <div style="color:#64748b;font-size:12px;line-height:1.6;">Phòng khám Đa khoa Hiếu Tâm</div>
                                            </td>
                                            <td align="right" style="padding:0 0 0 12px;vertical-align:middle;">
                                                <span style="display:inline-block;padding:6px 10px;border:1px solid ${content.badgeBorder};border-radius:16px;background:${content.badgeBackground};color:${content.statusColor};font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap;">${escapeHtml(content.status)}</span>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:24px 24px 26px;">
                                    <h1 style="margin:0 0 14px;color:#0f172a;font-size:18px;font-weight:700;line-height:1.4;">${escapeHtml(content.heading)}</h1>
                                    <p style="margin:0 0 10px;color:#334155;font-size:14px;line-height:1.7;">Kính chào <strong>${escapeHtml(appointment.patient_name)}</strong>,</p>
                                    <p style="margin:0 0 20px;color:#475569;font-size:14px;line-height:1.7;">${escapeHtml(content.message)}</p>
                                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                                        ${content.detailRows}
                                    </table>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:14px 24px 18px;border-top:1px solid #eef2f5;">
                                    <p style="margin:0;color:#94a3b8;font-size:11px;line-height:1.6;">${content.demoNote ? escapeHtml(content.demoNote) : 'Thông báo tự động từ Phòng khám Đa khoa Hiếu Tâm.'}</p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        `;
    await transporter.sendMail({
        from,
        to: appointment.patient_email,
        subject: content.subject,
        messageId,
        text: content.text,
        html
    });
}

module.exports = { formatDoctorDisplay, sendAppointmentEmail };
