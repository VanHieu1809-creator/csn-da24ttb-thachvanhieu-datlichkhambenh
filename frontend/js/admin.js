function escapeAdminMarkup(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function formatAdminDate(value) {
  if (!value) return '';
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  return year && month && day
    ? new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
      .format(new Date(year, month - 1, day))
    : String(value);
}

function adminAppointmentBadge(status) {
  const states = {
    pending: ['Chờ duyệt', 'badge-pending'],
    confirmed: ['Đã xác nhận', 'badge-confirmed'],
    rejected: ['Bị từ chối', 'badge-cancelled'],
    expired: ['Hết hạn', 'badge-cancelled'],
    cancelled: ['Đã hủy', 'badge-cancelled'],
    completed: ['Đã hoàn tất', 'badge-completed']
  };
  const [label, className] = states[status] || ['Không xác định', 'badge-pending'];
  return `<span class="status-badge ${className}">${label}</span>`;
}

function adminEmailDeliveryStatus(status) {
  const labels = {
    queued: 'Email đang chờ gửi',
    sending: 'Email đang được gửi',
    retry: 'Email lỗi, sẽ thử lại',
    sent: 'Email đã được máy chủ thư chấp nhận'
  };
  return labels[status] || '';
}

function adminDateToISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

let adminScheduleDoctorsLoaded = false;
let adminShiftRequestId = 0;
let adminDashboardRequestId = 0;
let adminAppointmentsChart = null;
let adminSpecialtyChart = null;
const knownPendingIds = new Set();
let latestPendingAppointments = [];
let isFirstPendingSync = true;
let adminPendingSyncTimer = null;
let adminPendingSyncRequestId = 0;
let adminRejectAppointmentId = null;
let adminRejectSubmitting = false;
const adminSoundStorageKey = 'adminSoundEnabled';
const adminShiftsById = new Map();
const adminSpecialtiesById = new Map();
const adminDoctorsById = new Map();
const adminDashboardNumberFormatter = new Intl.NumberFormat('vi-VN');
const adminSpecialtyChartColors = ['#0B4639', '#148868', '#2EB894', '#6AD6B8', '#BCEBE0', '#DDEFEA'];
const adminFeaturedSpecialties = [
  { label: 'Nội Tổng Quát', names: ['nội tổng quát'] },
  { label: 'Tim Mạch', names: ['tim mạch'] },
  { label: 'Nhi Khoa', names: ['nhi khoa'] },
  { label: 'Tai Mũi Họng', names: ['tai mũi họng'] },
  { label: 'Da Liễu', names: ['da liễu'] }
];

function updateAdminPendingBadge() {
  const badge = document.getElementById('navPendingBadge');
  const count = knownPendingIds.size;
  if (badge) {
    badge.textContent = String(count);
    badge.hidden = count === 0;
    badge.setAttribute('aria-label', `${count} lịch hẹn chờ duyệt`);
  }
  const dot = document.getElementById('adminNotifDot');
  if (dot) dot.hidden = count === 0;
  const countLabel = document.getElementById('adminNotifCount');
  if (countLabel) countLabel.textContent = String(count);
  renderAdminPendingNotifications();
}

function isAdminSoundEnabled() {
  return localStorage.getItem(adminSoundStorageKey) !== 'false';
}

function updateAdminSoundToggle() {
  const button = document.getElementById('adminSoundToggle');
  if (!button) return;
  const enabled = isAdminSoundEnabled();
  button.textContent = `Âm thanh: ${enabled ? 'Bật' : 'Tắt'}`;
  button.setAttribute('aria-pressed', String(enabled));
}

function renderAdminPendingNotifications() {
  const list = document.getElementById('adminNotifList');
  if (!list) return;
  const appointments = latestPendingAppointments.slice(0, 6);
  if (!appointments.length) {
    list.innerHTML = '<p class="admin-notif-empty">Hiện chưa có lịch hẹn chờ duyệt.</p>';
    return;
  }
  list.innerHTML = appointments.map(appointment => {
    const patientName = escapeAdminMarkup(appointment.patient_name || 'Bệnh nhân');
    const appointmentCode = escapeAdminMarkup(appointment.appointment_code || 'Chưa có mã');
    const doctorName = String(appointment.doctor_name || appointment.doctor_display || '').trim();
    const details = [
      String(appointment.slot_time || '').slice(0, 5),
      formatAdminToastDate(appointment.appointment_date),
      doctorName
    ].filter(Boolean).map(escapeAdminMarkup).join(' · ');
    return `
      <button type="button" class="admin-notif-item">
        <span class="admin-notif-item-heading">
          <strong>${patientName}</strong>
          <span class="admin-notif-code">${appointmentCode}</span>
        </span>
        <span class="admin-notif-item-details">${details}</span>
      </button>
    `;
  }).join('');
}

function closeAdminNotifPanel() {
  const panel = document.getElementById('adminNotifPanel');
  const button = document.getElementById('adminNotifBtn');
  if (panel) panel.hidden = true;
  if (button) button.setAttribute('aria-expanded', 'false');
}

function openAdminPendingAppointments() {
  closeAdminNotifPanel();
  document.getElementById('adminAppointmentStatusFilter').value = 'pending';
  document.getElementById('adminAppointmentSearch').value = '';
  const appointmentsLink = document.querySelector('.admin-sidebar .sidebar-menu li:nth-child(2) a');
  switchAdminTab('appointments', appointmentsLink);
}

function initializeAdminNotifications() {
  const button = document.getElementById('adminNotifBtn');
  const panel = document.getElementById('adminNotifPanel');
  button?.addEventListener('click', () => {
    const shouldOpen = panel.hidden;
    panel.hidden = !shouldOpen;
    button.setAttribute('aria-expanded', String(shouldOpen));
    if (shouldOpen) {
      const stack = document.getElementById('adminToastStack');
      while (stack?.firstElementChild) dismissAdminToast(stack.firstElementChild, true);
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.admin-notif')) closeAdminNotifPanel();
  });
  document.getElementById('adminSoundToggle')?.addEventListener('click', () => {
    localStorage.setItem(adminSoundStorageKey, String(!isAdminSoundEnabled()));
    updateAdminSoundToggle();
  });
  document.getElementById('adminNotifList')?.addEventListener('click', event => {
    if (event.target.closest('.admin-notif-item')) openAdminPendingAppointments();
  });
  document.getElementById('adminNotifViewAll')?.addEventListener('click', openAdminPendingAppointments);
  updateAdminSoundToggle();
}

function formatAdminToastDate(value) {
  const date = String(value || '').slice(0, 10);
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : date;
}

function playAdminAppointmentChime() {
  if (!isAdminSoundEnabled()) return;
  let audioContext;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext = new AudioContextClass();
    if (audioContext.state === 'suspended') {
      audioContext.close().catch(() => {});
      return;
    }
    const noteDuration = 0.56;
    [392, 523.25, 659.25, 783.99].forEach((frequency, index) => {
      const start = audioContext.currentTime + index * 0.6;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.connect(gain);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.04, start + 0.08);
      gain.gain.setValueAtTime(0.04, start + 0.36);
      gain.gain.exponentialRampToValueAtTime(0.001, start + noteDuration);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + noteDuration);
    });
    window.setTimeout(() => audioContext.close().catch(() => {}), 2600);
  } catch {
    if (audioContext) audioContext.close().catch(() => {});
  }
}

function dismissAdminToast(toast, immediate = false) {
  if (!toast || toast.dataset.closing === 'true') return;
  window.clearTimeout(Number(toast.dataset.dismissTimer));
  toast.dataset.closing = 'true';
  if (immediate) {
    toast.remove();
    return;
  }
  toast.classList.add('is-closing');
  window.setTimeout(() => toast.remove(), 220);
}

function showAdminStatusToast(message, type) {
  const stack = document.getElementById('adminToastStack');
  if (!stack) return;
  while (stack.children.length >= 3) {
    dismissAdminToast(stack.firstElementChild, true);
  }
  const icon = type === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation';
  const toast = document.createElement('article');
  toast.className = `clinic-toast clinic-toast-feedback clinic-toast--${type}`;
  toast.dataset.dismissTimer = String(window.setTimeout(() => dismissAdminToast(toast), 8000));
  toast.innerHTML = `
    <div class="clinic-toast-icon" aria-hidden="true"><i class="fa-solid ${icon}"></i></div>
    <div class="clinic-toast-content"><p class="clinic-toast-feedback-message">${escapeAdminMarkup(message)}</p></div>
    <button type="button" class="clinic-toast-close" aria-label="Đóng thông báo">×</button>
  `;
  toast.querySelector('.clinic-toast-close').addEventListener('click', () => dismissAdminToast(toast));
  stack.append(toast);
  requestAnimationFrame(() => toast.classList.add('is-visible'));
}

function showAdminAppointmentToast(appointment) {
  const stack = document.getElementById('adminToastStack');
  if (!stack) return;
  while (stack.children.length >= 3) {
    dismissAdminToast(stack.firstElementChild, true);
  }

  const patientName = escapeAdminMarkup(appointment.patient_name || 'Bệnh nhân');
  const doctorName = String(appointment.doctor_name || appointment.doctor_display || '').trim();
  const details = [
    String(appointment.slot_time || '').slice(0, 5),
    formatAdminToastDate(appointment.appointment_date),
    doctorName
  ].filter(Boolean).map(escapeAdminMarkup).join(' · ');
  const toast = document.createElement('article');
  toast.className = 'clinic-toast';
  toast.dataset.dismissTimer = String(window.setTimeout(() => dismissAdminToast(toast), 8000));
  toast.innerHTML = `
    <div class="clinic-toast-icon" aria-hidden="true"><i class="fa-regular fa-calendar-check"></i></div>
    <div class="clinic-toast-content">
      <div class="clinic-toast-heading">
        <strong>Có lịch hẹn mới!</strong>
        <button type="button" class="clinic-toast-close" aria-label="Đóng thông báo">×</button>
      </div>
      <p class="clinic-toast-description">Bệnh nhân <strong>${patientName}</strong> vừa đặt lịch khám.</p>
      <p class="clinic-toast-details">${details}</p>
      <div class="clinic-toast-footer">
        <span class="clinic-toast-status">Chờ duyệt</span>
        <button type="button" class="clinic-toast-link">Xem chi tiết →</button>
      </div>
    </div>
  `;
  toast.addEventListener('mouseenter', () => {
    window.clearTimeout(Number(toast.dataset.dismissTimer));
  });
  toast.addEventListener('mouseleave', () => {
    window.clearTimeout(Number(toast.dataset.dismissTimer));
    toast.dataset.dismissTimer = String(window.setTimeout(() => dismissAdminToast(toast), 3000));
  });
  toast.querySelector('.clinic-toast-close').addEventListener('click', () => dismissAdminToast(toast));
  toast.querySelector('.clinic-toast-link').addEventListener('click', () => {
    dismissAdminToast(toast);
    document.getElementById('adminAppointmentStatusFilter').value = 'pending';
    document.getElementById('adminAppointmentSearch').value = '';
    const appointmentsLink = document.querySelector('.admin-sidebar .sidebar-menu li:nth-child(2) a');
    switchAdminTab('appointments', appointmentsLink);
  });
  stack.append(toast);
  requestAnimationFrame(() => toast.classList.add('is-visible'));
}

async function syncAdminPendingAppointments() {
  const requestId = ++adminPendingSyncRequestId;
  try {
    const response = await apiRequest('/admin/appointments?status=pending');
    if (requestId !== adminPendingSyncRequestId) return;
    if (!Array.isArray(response.data)) throw new Error('Dữ liệu lịch hẹn chờ duyệt không hợp lệ.');
    const pendingAppointments = response.data;
    const currentIds = new Set(
      pendingAppointments
        .filter(appointment => appointment.id !== null && appointment.id !== undefined)
        .map(appointment => String(appointment.id))
    );
    if (isFirstPendingSync) {
      latestPendingAppointments = pendingAppointments;
      currentIds.forEach(id => knownPendingIds.add(id));
      isFirstPendingSync = false;
      updateAdminPendingBadge();
      return;
    }

    const newAppointments = pendingAppointments.filter(appointment =>
      appointment.id !== null &&
      appointment.id !== undefined &&
      !knownPendingIds.has(String(appointment.id))
    );
    latestPendingAppointments = pendingAppointments;
    knownPendingIds.clear();
    currentIds.forEach(id => knownPendingIds.add(id));
    updateAdminPendingBadge();

    if (newAppointments.length) {
      newAppointments.slice(0, 2).forEach(showAdminAppointmentToast);
      playAdminAppointmentChime();
      if (!document.getElementById('adminAppointmentsPanel')?.hidden) loadAdminAppointments();
    }
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      window.clearInterval(adminPendingSyncTimer);
      adminPendingSyncTimer = null;
      return;
    }
    console.error('Không thể đồng bộ lịch hẹn chờ duyệt:', error.message);
  }
}

async function loadAdminSpecialties() {
  const tbody = document.getElementById('adminSpecialtiesBody');
  const status = document.getElementById('adminSpecialtiesStatus');
  if (!tbody || !status) return;

  status.setAttribute('role', 'status');
  status.textContent = 'Đang tải danh sách chuyên khoa...';
  adminSpecialtiesById.clear();
  tbody.innerHTML = '';

  try {
    const response = await apiRequest('/admin/specialties');
    if (!Array.isArray(response.data)) throw new Error('Dữ liệu chuyên khoa không hợp lệ.');
    const specialties = response.data;
    if (!specialties.length) {
      status.textContent = '';
      tbody.innerHTML = '<tr><td colspan="6">Chưa có chuyên khoa</td></tr>';
      return;
    }

    specialties.forEach(item => adminSpecialtiesById.set(String(item.id), item));
    tbody.innerHTML = specialties.map(specialty => {
      const active = Number(specialty.is_active) === 1;
      return `
        <tr>
          <td><strong>${escapeAdminMarkup(specialty.code || '—')}</strong></td>
          <td>${escapeAdminMarkup(specialty.name)}</td>
          <td>${escapeAdminMarkup(specialty.description || '—')}</td>
          <td>${escapeAdminMarkup(specialty.doctor_count ?? 0)}</td>
          <td><span class="status-badge ${active ? 'badge-confirmed' : 'badge-cancelled'}">${active ? 'Hoạt động' : 'Tạm ngưng'}</span></td>
          <td>
            <div class="admin-shift-actions">
              <button type="button" class="btn btn-light-outline admin-specialty-edit" data-id="${escapeAdminMarkup(specialty.id)}">Sửa</button>
              <button type="button" class="btn ${active ? 'btn-light-outline' : 'btn-primary'} admin-specialty-toggle"
                data-id="${escapeAdminMarkup(specialty.id)}" data-active="${active ? '1' : '0'}">
                ${active ? 'Tạm ngưng' : 'Kích hoạt'}
              </button>
              <button type="button" class="btn btn-light-outline admin-specialty-delete" data-id="${escapeAdminMarkup(specialty.id)}">Xóa</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
    status.textContent = `Có ${specialties.length} chuyên khoa.`;
  } catch (error) {
    status.setAttribute('role', 'alert');
    status.innerHTML = `${escapeAdminMarkup(error.message || 'Không thể tải danh sách chuyên khoa.')} <button type="button" class="booking-retry" id="adminSpecialtiesRetry">Thử lại</button>`;
    console.error('Không thể tải danh sách chuyên khoa quản trị:', error.message);
  }
}

async function createAdminSpecialty(event) {
  event.preventDefault();
  const form = document.getElementById('adminSpecialtyForm');
  const errorMessage = document.getElementById('adminSpecialtyFormError');
  const submitButton = document.getElementById('adminSpecialtySubmitButton');
  const notice = document.getElementById('adminSpecialtiesNotice');
  const formData = new FormData(form);
  const payload = {
    name: String(formData.get('name') || '').trim(),
    code: String(formData.get('code') || '').trim().toUpperCase(),
    description: String(formData.get('description') || '').trim()
  };

  errorMessage.hidden = true;
  errorMessage.textContent = '';
  submitButton.disabled = true;

  try {
    const response = await apiRequest('/admin/specialties', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    form.reset();
    form.hidden = true;
    notice.setAttribute('role', 'status');
    notice.textContent = response.message || 'Thêm chuyên khoa thành công.';
    await loadAdminSpecialties();
  } catch (error) {
    errorMessage.textContent = error.message || 'Không thể tạo chuyên khoa.';
    errorMessage.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
}

function openAdminSpecialtyEdit(specialtyId) {
  const specialty = adminSpecialtiesById.get(String(specialtyId));
  const notice = document.getElementById('adminSpecialtiesNotice');
  if (!specialty) {
    notice.setAttribute('role', 'alert');
    notice.textContent = 'Chuyên khoa không còn trong danh sách. Vui lòng tải lại.';
    return;
  }

  const dialog = document.getElementById('adminSpecialtyEditDialog');
  const form = document.getElementById('adminSpecialtyEditForm');
  form.dataset.specialtyId = String(specialty.id);
  document.getElementById('adminSpecialtyEditCode').value = specialty.code || '';
  form.elements.name.value = specialty.name || '';
  form.elements.description.value = specialty.description || '';
  form.elements.is_active.value = Number(specialty.is_active) === 1 ? '1' : '0';

  const errorMessage = document.getElementById('adminSpecialtyEditError');
  errorMessage.hidden = true;
  errorMessage.textContent = '';
  document.getElementById('adminSpecialtyEditSubmit').disabled = false;
  dialog.showModal();
  form.elements.name.focus();
}

async function updateAdminSpecialty(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const errorMessage = document.getElementById('adminSpecialtyEditError');
  const submitButton = document.getElementById('adminSpecialtyEditSubmit');
  const notice = document.getElementById('adminSpecialtiesNotice');

  errorMessage.hidden = true;
  errorMessage.textContent = '';
  submitButton.disabled = true;

  try {
    const formData = new FormData(form);
    const response = await apiRequest(`/admin/specialties/${encodeURIComponent(form.dataset.specialtyId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: String(formData.get('name') || '').trim(),
        description: String(formData.get('description') || '').trim(),
        is_active: Number(formData.get('is_active'))
      })
    });

    document.getElementById('adminSpecialtyEditDialog').close();
    await loadAdminSpecialties();
    notice.setAttribute('role', 'status');
    notice.textContent = response.message || 'Cập nhật chuyên khoa thành công.';
  } catch (error) {
    errorMessage.textContent = error.message || 'Không thể cập nhật chuyên khoa.';
    errorMessage.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
}

async function toggleAdminSpecialtyStatus(button) {
  const id = button.dataset.id;
  const isActive = button.dataset.active === '1';
  if (isActive && !await window.showConfirmModal({
    title: 'Tạm ngưng chuyên khoa',
    message: 'Chuyên khoa này sẽ không còn được sử dụng khi bệnh nhân đặt lịch. Bạn có muốn tiếp tục không?',
    confirmText: 'Tạm ngưng'
  })) return;

  button.disabled = true;
  const notice = document.getElementById('adminSpecialtiesNotice');
  notice.setAttribute('role', 'status');
  notice.textContent = isActive ? 'Đang tạm ngưng chuyên khoa...' : 'Đang kích hoạt chuyên khoa...';

  try {
    const response = await apiRequest(`/admin/specialties/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: isActive ? 0 : 1 })
    });
    await loadAdminSpecialties();
    notice.textContent = response.message || 'Đã cập nhật trạng thái chuyên khoa.';
  } catch (error) {
    notice.setAttribute('role', 'alert');
    notice.textContent = error.message || 'Không thể cập nhật trạng thái chuyên khoa.';
    button.disabled = false;
  }
}

async function deleteAdminSpecialty(specialtyId) {
  if (!await window.showConfirmModal({
    title: 'Xóa chuyên khoa',
    message: 'Bạn có chắc chắn muốn xóa chuyên khoa này không?',
    confirmText: 'Xóa',
    variant: 'danger'
  })) return;
  const notice = document.getElementById('adminSpecialtiesNotice');
  notice.setAttribute('role', 'status');
  notice.textContent = 'Đang xóa chuyên khoa...';

  try {
    const response = await apiRequest(`/admin/specialties/${encodeURIComponent(specialtyId)}`, {
      method: 'DELETE'
    });
    await loadAdminSpecialties();
    notice.setAttribute('role', 'status');
    notice.textContent = response.message || 'Xóa chuyên khoa thành công.';
  } catch (error) {
    notice.setAttribute('role', 'alert');
    notice.textContent = error.message || 'Không thể xóa chuyên khoa.';
  }
}

async function loadAdminScheduleDoctors() {
  const filter = document.getElementById('adminScheduleDoctorFilter');
  const formSelect = document.getElementById('adminScheduleCreateDoctor');
  const status = document.getElementById('adminScheduleDoctorsStatus');
  if (!filter || !formSelect || !status || adminScheduleDoctorsLoaded) return;

  filter.disabled = true;
  formSelect.disabled = true;
  filter.innerHTML = '<option value="all">Đang tải bác sĩ...</option>';
  formSelect.innerHTML = '<option value="">Đang tải bác sĩ...</option>';
  status.setAttribute('role', 'status');
  status.textContent = '';
  try {
    const response = await apiRequest('/admin/doctors');
    if (!Array.isArray(response.data)) throw new Error('Dữ liệu danh sách bác sĩ không hợp lệ.');
    const doctorOptions = response.data.map(doctor =>
      `<option value="${escapeAdminMarkup(doctor.id)}">${escapeAdminMarkup(doctor.display_name || doctor.full_name)}</option>`
    ).join('');
    filter.innerHTML = '<option value="all">Tất cả bác sĩ</option>' + doctorOptions;
    formSelect.innerHTML = '<option value="">Chọn bác sĩ</option>' + doctorOptions;
    filter.disabled = false;
    formSelect.disabled = false;
    adminScheduleDoctorsLoaded = true;
  } catch (error) {
    status.setAttribute('role', 'alert');
    status.innerHTML = `${escapeAdminMarkup(error.message || 'Không thể tải danh sách bác sĩ.')} <button type="button" class="booking-retry" id="adminScheduleDoctorsRetry">Thử lại</button>`;
    console.error('Không thể tải danh sách bác sĩ lọc ca trực:', error.message);
  }
}

async function loadAdminShifts() {
  const tbody = document.getElementById('adminSchedulesBody');
  const status = document.getElementById('adminSchedulesStatus');
  const doctorFilter = document.getElementById('adminScheduleDoctorFilter');
  const weekStart = document.getElementById('adminScheduleWeekStart');
  const weekEnd = document.getElementById('adminScheduleWeekEnd');
  if (!tbody || !status || !doctorFilter || !weekStart || !weekEnd) return;
  if (!weekStart.value || !weekEnd.value) {
    status.setAttribute('role', 'alert');
    status.textContent = 'Vui lòng chọn ngày bắt đầu và ngày kết thúc.';
    return;
  }
  if (weekStart.value > weekEnd.value) {
    status.setAttribute('role', 'alert');
    status.textContent = 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.';
    return;
  }

  const requestId = ++adminShiftRequestId;
  const params = new URLSearchParams({
    doctor_id: doctorFilter.value || 'all',
    week_start: weekStart.value,
    week_end: weekEnd.value
  });
  status.setAttribute('role', 'status');
  status.textContent = 'Đang tải ca trực...';
  adminShiftsById.clear();
  tbody.innerHTML = '';

  try {
    const response = await apiRequest(`/admin/shifts?${params.toString()}`);
    if (requestId !== adminShiftRequestId) return false;
    if (!Array.isArray(response.data)) throw new Error('Dữ liệu ca trực không hợp lệ.');
    const shifts = response.data;
    if (!shifts.length) {
      status.textContent = 'Không có ca trực trong khoảng ngày đã chọn.';
      return true;
    }

    shifts.forEach(shift => adminShiftsById.set(String(shift.id), shift));
    tbody.innerHTML = shifts.map(shift => {
      const shiftDate = String(shift.shift_date || '').slice(0, 10);
      return `
        <tr>
          <td>${escapeAdminMarkup(shift.doctor_display || '—')}</td>
          <td>${escapeAdminMarkup(shift.specialty_name || '—')}</td>
          <td>${escapeAdminMarkup(formatAdminDate(shiftDate) || '—')}</td>
          <td>${escapeAdminMarkup(String(shift.start_time || '').slice(0, 5))} – ${escapeAdminMarkup(String(shift.end_time || '').slice(0, 5))}</td>
          <td>${escapeAdminMarkup(shift.slot_duration ?? '—')}</td>
          <td>${escapeAdminMarkup(shift.active_bookings ?? 0)}</td>
          <td>
            <div class="admin-shift-actions">
              <button type="button" class="btn btn-light-outline admin-shift-edit" data-id="${escapeAdminMarkup(shift.id)}">Sửa ca</button>
              <button type="button" class="btn btn-light-outline admin-shift-delete" data-id="${escapeAdminMarkup(shift.id)}">Xóa ca</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
    status.textContent = `Có ${shifts.length} ca trực trong khoảng ngày đã chọn.`;
    return true;
  } catch (error) {
    if (requestId !== adminShiftRequestId) return false;
    status.setAttribute('role', 'alert');
    status.innerHTML = `${escapeAdminMarkup(error.message || 'Không thể tải danh sách ca trực.')} <button type="button" class="booking-retry" id="adminShiftsRetry">Thử lại</button>`;
    console.error('Không thể tải danh sách ca trực quản trị:', error.message);
    return false;
  }
}

async function createAdminShift(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.getElementById('adminScheduleCreateStatus');
  const submitButton = document.getElementById('adminScheduleCreateButton');
  message.hidden = true;
  message.textContent = '';
  submitButton.disabled = true;

  try {
    const formData = new FormData(form);
    const response = await apiRequest('/admin/shifts', {
      method: 'POST',
      body: JSON.stringify({
        doctor_id: formData.get('doctor_id'),
        shift_date: formData.get('shift_date'),
        start_time: formData.get('start_time'),
        end_time: formData.get('end_time'),
        slot_duration: formData.get('slot_duration')
      })
    });
    form.reset();
    form.elements.slot_duration.value = '30';
    message.classList.remove('admin-schedule-error');
    message.classList.add('admin-schedule-success');
    message.setAttribute('role', 'status');
    message.textContent = response.message || 'Tạo ca trực mới thành công.';
    message.hidden = false;
    await loadAdminShifts();
  } catch (error) {
    message.classList.remove('admin-schedule-success');
    message.classList.add('admin-schedule-error');
    message.setAttribute('role', 'alert');
    message.textContent = error.message || 'Không thể tạo ca trực.';
    message.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
}

function openAdminShiftEdit(shiftId) {
  const shift = adminShiftsById.get(String(shiftId));
  const status = document.getElementById('adminSchedulesStatus');
  if (!shift) {
    status.setAttribute('role', 'alert');
    status.textContent = 'Ca trực không còn trong danh sách. Vui lòng tải lại.';
    return;
  }

  const dialog = document.getElementById('adminShiftEditDialog');
  const form = document.getElementById('adminShiftEditForm');
  form.dataset.shiftId = String(shift.id);
  document.getElementById('adminShiftEditDoctor').value = shift.doctor_display || '';
  form.elements.shift_date.value = String(shift.shift_date || '').slice(0, 10);
  form.elements.start_time.value = String(shift.start_time || '').slice(0, 5);
  form.elements.end_time.value = String(shift.end_time || '').slice(0, 5);
  form.elements.slot_duration.value = String(shift.slot_duration ?? '30');

  const errorMessage = document.getElementById('adminShiftEditError');
  errorMessage.hidden = true;
  errorMessage.textContent = '';
  document.getElementById('adminShiftEditSubmit').disabled = false;
  dialog.showModal();
  form.elements.shift_date.focus();
}

async function updateAdminShift(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const errorMessage = document.getElementById('adminShiftEditError');
  const submitButton = document.getElementById('adminShiftEditSubmit');
  errorMessage.hidden = true;
  errorMessage.textContent = '';
  submitButton.disabled = true;

  try {
    const formData = new FormData(form);
    const response = await apiRequest(`/admin/shifts/${encodeURIComponent(form.dataset.shiftId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        shift_date: formData.get('shift_date'),
        start_time: formData.get('start_time'),
        end_time: formData.get('end_time'),
        slot_duration: formData.get('slot_duration')
      })
    });

    document.getElementById('adminShiftEditDialog').close();
    if (await loadAdminShifts()) {
      const status = document.getElementById('adminSchedulesStatus');
      status.setAttribute('role', 'status');
      status.textContent = response.message || 'Cập nhật ca trực thành công.';
    }
  } catch (error) {
    errorMessage.textContent = error.message || 'Không thể cập nhật ca trực.';
    errorMessage.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
}

async function deleteAdminShift(shiftId) {
  if (!await window.showConfirmModal({
    title: 'Xóa ca trực',
    message: 'Bạn có chắc chắn muốn xóa ca trực này không?',
    confirmText: 'Xóa',
    variant: 'danger'
  })) return;
  const status = document.getElementById('adminSchedulesStatus');
  status.setAttribute('role', 'status');
  status.textContent = 'Đang xóa ca trực...';
  try {
    const response = await apiRequest(`/admin/shifts/${encodeURIComponent(shiftId)}`, {
      method: 'DELETE'
    });
    await loadAdminShifts();
    status.setAttribute('role', 'status');
    status.textContent = response.message || 'Xóa ca trực thành công.';
  } catch (error) {
    status.setAttribute('role', 'alert');
    status.textContent = error.message || 'Không thể xóa ca trực.';
  }
}

function formatAdminDashboardNumber(value) {
  const number = Number(value);
  return adminDashboardNumberFormatter.format(Number.isFinite(number) ? number : 0);
}

function getAdminDashboardDateKey(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return adminDateToISO(value);
  return String(value || '').slice(0, 10);
}

function getLastSevenAdminDays() {
  const today = new Date();
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - index));
    return {
      key: adminDateToISO(date),
      label: new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(date)
    };
  });
}

function aggregateAdminAppointments(appointments) {
  const dailyCounts = new Map();
  const specialtyCounts = new Map();
  appointments.forEach(appointment => {
    const date = getAdminDashboardDateKey(appointment.appointment_date);
    if (date) dailyCounts.set(date, (dailyCounts.get(date) || 0) + 1);
    const specialty = String(appointment.specialty_name || appointment.specialty || 'Khác');
    specialtyCounts.set(specialty, (specialtyCounts.get(specialty) || 0) + 1);
  });
  return {
    daily_chart: Array.from(dailyCounts, ([appointment_date, count]) => ({ appointment_date, count })),
    specialty_chart: Array.from(specialtyCounts, ([specialty_name, count]) => ({ specialty_name, count }))
  };
}

async function getAdminDashboardChartData(data) {
  if (Array.isArray(data.daily_chart) && Array.isArray(data.specialty_chart)) {
    return { dailyRows: data.daily_chart, specialtyRows: data.specialty_chart, error: '' };
  }

  try {
    const response = await apiRequest('/admin/appointments?status=all');
    const appointments = Array.isArray(response.data) ? response.data : [];
    const aggregated = aggregateAdminAppointments(appointments);
    return {
      dailyRows: Array.isArray(data.daily_chart) ? data.daily_chart : aggregated.daily_chart,
      specialtyRows: Array.isArray(data.specialty_chart) ? data.specialty_chart : aggregated.specialty_chart,
      error: ''
    };
  } catch (error) {
    return {
      dailyRows: Array.isArray(data.daily_chart) ? data.daily_chart : [],
      specialtyRows: Array.isArray(data.specialty_chart) ? data.specialty_chart : [],
      error: `Không thể tải đầy đủ dữ liệu biểu đồ: ${error.message || 'lỗi kết nối API'}.`
    };
  }
}

function setAdminDashboardStatus(message, isError) {
  const status = document.getElementById('adminDashboardStatus');
  if (!status) return;
  status.textContent = message;
  status.hidden = !message;
  status.classList.toggle('is-error', Boolean(isError));
}

function updateAdminDashboardCounts(counts) {
  document.getElementById('statTotalAppt').textContent =
    formatAdminDashboardNumber(counts.total_appointments);
  document.getElementById('statTotalPatients').textContent =
    formatAdminDashboardNumber(counts.patients);
  document.getElementById('statPendingAppointments').textContent =
    formatAdminDashboardNumber(counts.pending);
  document.getElementById('statCancelledAppointments').textContent =
    formatAdminDashboardNumber(
      (Number(counts.cancelled) || 0) + (Number(counts.rejected) || 0) + (Number(counts.expired) || 0)
    );
}

function updateAdminRecentAppointments(appointments, fallbackMessage) {
  const tbody = document.getElementById('adminAppointmentsBody');
  if (!tbody) return;
  const rows = Array.isArray(appointments) ? appointments : [];
  tbody.innerHTML = rows.slice(0, 8).map(item => `
    <tr>
      <td><strong>${escapeAdminMarkup(item.appointment_code)}</strong></td>
      <td>${escapeAdminMarkup(item.patient_name)}</td>
      <td>${escapeAdminMarkup(item.doctor_display || item.doctor_name)}</td>
      <td>${escapeAdminMarkup(formatAdminDate(item.appointment_date))}</td>
      <td>${adminAppointmentBadge(item.status)}</td>
    </tr>
  `).join('') || `<tr><td colspan="5">${escapeAdminMarkup(fallbackMessage || 'Chưa có lịch hẹn.')}</td></tr>`;
}

function destroyAdminDashboardCharts() {
  if (adminAppointmentsChart) {
    adminAppointmentsChart.destroy();
    adminAppointmentsChart = null;
  }
  if (adminSpecialtyChart) {
    adminSpecialtyChart.destroy();
    adminSpecialtyChart = null;
  }
}

function normalizeAdminSpecialtyName(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function getAdminSpecialtyBreakdown(rows) {
  const countsByName = new Map();
  rows.forEach(row => {
    const name = String(row.specialty_name || row.name || 'Khác');
    countsByName.set(name, (countsByName.get(name) || 0) + (Number(row.count) || 0));
  });

  const featuredNames = new Set(adminFeaturedSpecialties.flatMap(specialty =>
    specialty.names.map(normalizeAdminSpecialtyName)
  ));
  const entries = adminFeaturedSpecialties.map(specialty => {
    const names = new Set(specialty.names.map(normalizeAdminSpecialtyName));
    const count = Array.from(countsByName).reduce((total, [name, value]) => (
      names.has(normalizeAdminSpecialtyName(name)) ? total + value : total
    ), 0);
    return { label: specialty.label, count };
  });
  const otherCount = Array.from(countsByName).reduce((total, [name, value]) => (
    featuredNames.has(normalizeAdminSpecialtyName(name)) ? total : total + value
  ), 0);
  const hasOtherSpecialties = Array.from(countsByName.keys()).some(name =>
    !featuredNames.has(normalizeAdminSpecialtyName(name))
  );
  if (hasOtherSpecialties || otherCount > 0) {
    entries.push({ label: 'Chuyên khoa khác', count: otherCount });
  }
  return entries;
}

function renderAdminDashboardCharts(dailyRows, specialtyRows, totalAppointments) {
  destroyAdminDashboardCharts();
  if (typeof Chart === 'undefined') {
    return 'Không tải được thư viện biểu đồ Chart.js.';
  }

  const days = getLastSevenAdminDays();
  const countsByDate = new Map();
  dailyRows.forEach(row => {
    const date = getAdminDashboardDateKey(row.appointment_date || row.date);
    if (date) countsByDate.set(date, (countsByDate.get(date) || 0) + (Number(row.count) || 0));
  });
  const dailyCounts = days.map(day => countsByDate.get(day.key) || 0);
  const maximum = Math.max(0, ...dailyCounts);
  const stepSize = maximum <= 8 ? 2 : maximum <= 20 ? 5 : Math.ceil(maximum / 4);
  const scaleMaximum = maximum <= 8 ? 8 : Math.ceil(maximum / stepSize) * stepSize;
  const dailyCanvas = document.getElementById('adminAppointmentsChart');
  const dailyContext = dailyCanvas && dailyCanvas.getContext('2d');
  if (!dailyContext) return 'Không thể khởi tạo canvas biểu đồ lịch hẹn.';

  adminAppointmentsChart = new Chart(dailyContext, {
    type: 'line',
    data: {
      labels: days.map(day => day.label),
      datasets: [{
        data: dailyCounts,
        borderColor: '#148868',
        borderWidth: 3,
        pointRadius: 3,
        pointHoverRadius: 5,
        pointBackgroundColor: '#148868',
        pointBorderColor: '#148868',
        tension: 0.4,
        fill: true,
        backgroundColor: context => {
          const chartArea = context.chart.chartArea;
          if (!chartArea) return 'rgba(20, 136, 104, 0.12)';
          const gradient = context.chart.ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, 'rgba(20, 136, 104, 0.28)');
          gradient.addColorStop(1, 'rgba(20, 136, 104, 0.01)');
          return gradient;
        }
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: 'index' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f3d2e',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          cornerRadius: 8,
          displayColors: false,
          callbacks: { label: context => `${context.parsed.y} lịch hẹn` }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: '#71827e', maxRotation: 0 }
        },
        y: {
          beginAtZero: true,
          max: scaleMaximum,
          ticks: { stepSize, precision: 0, color: '#71827e' },
          grid: { color: 'rgba(11, 70, 57, 0.10)', borderDash: [3, 3] },
          border: { display: false }
        }
      }
    }
  });

  const breakdown = getAdminSpecialtyBreakdown(specialtyRows);
  const specialtyLabels = breakdown.map(entry => entry.label);
  const specialtyCounts = breakdown.map(entry => entry.count);
  const specialtyColors = breakdown.map((_, index) =>
    adminSpecialtyChartColors[index % adminSpecialtyChartColors.length]
  );
  const specialtyCanvas = document.getElementById('adminSpecialtyChart');
  const specialtyContext = specialtyCanvas && specialtyCanvas.getContext('2d');
  if (!specialtyContext) {
    destroyAdminDashboardCharts();
    return 'Không thể khởi tạo canvas biểu đồ chuyên khoa.';
  }

  const centerLabelPlugin = {
    id: 'adminSpecialtyCenterLabel',
    afterDraw(chart) {
      const { chartArea, ctx } = chart;
      if (!chartArea) return;
      const centerX = (chartArea.left + chartArea.right) / 2;
      const centerY = (chartArea.top + chartArea.bottom) / 2;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0B4639';
      ctx.font = '800 25px "Be Vietnam Pro", sans-serif';
      ctx.fillText(formatAdminDashboardNumber(totalAppointments), centerX, centerY - 9);
      ctx.fillStyle = '#71827e';
      ctx.font = '400 11px "Be Vietnam Pro", sans-serif';
      ctx.fillText('Lịch hẹn', centerX, centerY + 13);
      ctx.restore();
    }
  };

  adminSpecialtyChart = new Chart(specialtyContext, {
    type: 'doughnut',
    data: {
      labels: specialtyLabels,
      datasets: [{
        data: specialtyCounts,
        backgroundColor: specialtyColors,
        borderWidth: 0,
        hoverOffset: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f3d2e',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          cornerRadius: 8,
          callbacks: {
            label: context => `${context.label}: ${formatAdminDashboardNumber(context.parsed)} lịch hẹn`
          }
        }
      }
    },
    plugins: [centerLabelPlugin]
  });

  const legend = document.getElementById('adminSpecialtyLegend');
  if (legend) {
    legend.innerHTML = breakdown.map((entry, index) => `
      <li><span class="admin-chart-legend-swatch" style="background-color:${specialtyColors[index]}"></span>
        <span>${escapeAdminMarkup(entry.label)}</span></li>
    `).join('');
  }
  return '';
}

function getAdminDashboardFallbackData() {
  const days = getLastSevenAdminDays();
  return {
    counts: {
      total_appointments: 28,
      patients: 22,
      pending: 5,
      cancelled: 2,
      rejected: 1,
      expired: 0
    },
    daily_chart: days.map((day, index) => ({ appointment_date: day.key, count: index + 1 })),
    specialty_chart: [
      { specialty_name: 'Nội tổng quát', count: 10 },
      { specialty_name: 'Tim mạch', count: 6 },
      { specialty_name: 'Nhi khoa', count: 4 },
      { specialty_name: 'Tai mũi họng', count: 3 },
      { specialty_name: 'Da liễu', count: 2 },
      { specialty_name: 'Chuyên khoa khác', count: 3 }
    ],
    recent_appointments: []
  };
}

async function loadAdminDashboard() {
  const requestId = ++adminDashboardRequestId;
  setAdminDashboardStatus('Đang tải thống kê...', false);
  try {
    const response = await apiRequest('/admin/stats');
    const data = response.data || {};
    const chartData = await getAdminDashboardChartData(data);
    if (requestId !== adminDashboardRequestId) return;

    const counts = data.counts || {};
    const holdPolicy = document.getElementById('adminHoldPolicy');
    if (holdPolicy && Number.isFinite(Number(data.appointment_hold_minutes))) {
      holdPolicy.textContent = `Yêu cầu Chờ duyệt giữ chỗ tối đa ${data.appointment_hold_minutes} phút kể từ lúc gửi.`;
    }
    updateAdminDashboardCounts(counts);
    updateAdminRecentAppointments(data.recent_appointments);

    let statusMessage = chartData.error;
    try {
      const chartMessage = renderAdminDashboardCharts(
        chartData.dailyRows,
        chartData.specialtyRows,
        counts.total_appointments
      );
      if (chartMessage) statusMessage = [statusMessage, chartMessage].filter(Boolean).join(' ');
    } catch (error) {
      destroyAdminDashboardCharts();
      statusMessage = [statusMessage, `Không thể vẽ biểu đồ: ${error.message || 'lỗi không xác định'}.`]
        .filter(Boolean)
        .join(' ');
    }
    setAdminDashboardStatus(statusMessage, Boolean(statusMessage));
  } catch (error) {
    if (requestId !== adminDashboardRequestId) return;
    destroyAdminDashboardCharts();
    if (error.status === 401 || error.status === 403) {
      document.getElementById('statTotalAppt').textContent = '—';
      document.getElementById('statTotalPatients').textContent = '—';
      document.getElementById('statPendingAppointments').textContent = '—';
      document.getElementById('statCancelledAppointments').textContent = '—';
      updateAdminRecentAppointments([], 'Cần đăng nhập bằng tài khoản quản trị.');
      setAdminDashboardStatus('Phiên quản trị không hợp lệ. Đang chuyển tới trang đăng nhập.', true);
      return;
    }

    const fallback = getAdminDashboardFallbackData();
    updateAdminDashboardCounts(fallback.counts);
    updateAdminRecentAppointments([], 'Lịch hẹn gần đây chỉ tải khi API hoạt động.');
    let statusMessage = `Không thể tải thống kê thật (${error.message || 'lỗi kết nối API'}). Đang hiển thị dữ liệu minh họa.`;
    try {
      const chartMessage = renderAdminDashboardCharts(
        fallback.daily_chart,
        fallback.specialty_chart,
        fallback.counts.total_appointments
      );
      if (chartMessage) statusMessage += ` ${chartMessage}`;
    } catch (chartError) {
      destroyAdminDashboardCharts();
      statusMessage += ` Không thể vẽ biểu đồ: ${chartError.message || 'lỗi không xác định'}.`;
    }
    setAdminDashboardStatus(statusMessage, true);
  }
}

async function loadAdminAppointments() {
  const tbody = document.getElementById('adminAppointmentsManagerBody');
  const status = document.getElementById('adminAppointmentsStatus');
  if (!tbody || !status) return;

  const statusFilter = document.getElementById('adminAppointmentStatusFilter').value;
  const search = document.getElementById('adminAppointmentSearch').value.trim();
  const params = new URLSearchParams();
  if (statusFilter !== 'all') params.set('status', statusFilter);
  if (search) params.set('search', search);
  status.textContent = 'Đang tải yêu cầu đặt lịch...';
  tbody.innerHTML = '';

  try {
    const response = await apiRequest(`/admin/appointments?${params.toString()}`);
    const appointments = Array.isArray(response.data) ? response.data : [];
    tbody.innerHTML = appointments.map(appointment => {
      const canReview = appointment.status === 'pending';
      const expiresAt = appointment.hold_expires_at
        ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
          .format(new Date(appointment.hold_expires_at))
        : '';
      return `
        <tr>
          <td><strong>${escapeAdminMarkup(appointment.appointment_code)}</strong></td>
          <td>${escapeAdminMarkup(appointment.patient_name)}<br>
            <small>${escapeAdminMarkup(appointment.patient_phone)} · ${escapeAdminMarkup(appointment.patient_email)}</small>
          </td>
          <td>${escapeAdminMarkup(appointment.doctor_display)}<br>
            <small>${escapeAdminMarkup(appointment.specialty_name)} · ${escapeAdminMarkup(appointment.room_number)}</small>
          </td>
          <td>${escapeAdminMarkup(formatAdminDate(appointment.appointment_date))}<br>
            <small>${escapeAdminMarkup(String(appointment.slot_time).slice(0, 5))}–${escapeAdminMarkup(String(appointment.end_time).slice(0, 5))}</small>
          </td>
          <td>${adminAppointmentBadge(appointment.status)}
            ${canReview ? `<small class="admin-hold-expiry">Giữ chỗ đến ${escapeAdminMarkup(expiresAt)}</small>` : ''}
            ${appointment.cancel_reason ? `<small class="admin-rejection-reason">${escapeAdminMarkup(appointment.cancel_reason)}</small>` : ''}
            ${appointment.email_delivery_status ? `<small class="admin-email-status">${escapeAdminMarkup(adminEmailDeliveryStatus(appointment.email_delivery_status))}</small>` : ''}
          </td>
          <td class="admin-appointment-actions">
            ${canReview ? `
              <button type="button" class="btn btn-primary admin-appointment-action" data-action="approve" data-id="${escapeAdminMarkup(appointment.id)}" data-appointment-code="${escapeAdminMarkup(appointment.appointment_code)}" data-patient-name="${escapeAdminMarkup(appointment.patient_name)}">Duyệt</button>
              <button type="button" class="btn btn-light-outline admin-appointment-action" data-action="reject" data-id="${escapeAdminMarkup(appointment.id)}" data-appointment-code="${escapeAdminMarkup(appointment.appointment_code)}" data-patient-name="${escapeAdminMarkup(appointment.patient_name)}" data-doctor-name="${escapeAdminMarkup(appointment.doctor_name || appointment.doctor_display)}" data-appointment-date="${escapeAdminMarkup(appointment.appointment_date)}" data-slot-time="${escapeAdminMarkup(appointment.slot_time)}">Từ chối</button>
            ` : appointment.status === 'confirmed' ? `
              <button type="button" class="btn btn-primary admin-appointment-action" data-action="complete" data-id="${escapeAdminMarkup(appointment.id)}" data-appointment-code="${escapeAdminMarkup(appointment.appointment_code)}" data-patient-name="${escapeAdminMarkup(appointment.patient_name)}">Hoàn tất</button>
              <button type="button" class="btn btn-light-outline admin-appointment-action" data-action="cancel" data-id="${escapeAdminMarkup(appointment.id)}" data-appointment-code="${escapeAdminMarkup(appointment.appointment_code)}" data-patient-name="${escapeAdminMarkup(appointment.patient_name)}">Hủy lịch</button>
            ` : '—'}
          </td>
        </tr>
      `;
    }).join('');
    status.textContent = appointments.length ? `Có ${appointments.length} lịch hẹn.` : 'Không có lịch hẹn ở trạng thái này.';
  } catch (error) {
    status.textContent = error.message || 'Không thể tải yêu cầu đặt lịch.';
    status.setAttribute('role', 'alert');
    console.error('Không thể tải danh sách lịch hẹn quản trị:', error.message);
  }
}

function updateAdminRejectFormState(submitting) {
  adminRejectSubmitting = submitting;
  const textarea = document.getElementById('adminRejectReason');
  const submitButton = document.getElementById('adminAppointmentRejectSubmit');
  const closeButton = document.getElementById('adminAppointmentRejectClose');
  const cancelButton = document.getElementById('adminAppointmentRejectCancel');
  if (!textarea || !submitButton || !closeButton || !cancelButton) return;
  const reason = textarea.value.trim();
  textarea.disabled = submitting;
  submitButton.disabled = submitting || !reason;
  submitButton.textContent = submitting ? 'Đang từ chối...' : 'Từ chối lịch hẹn';
  closeButton.disabled = submitting;
  cancelButton.disabled = submitting;
}

function updateAdminRejectReasonCounter() {
  const textarea = document.getElementById('adminRejectReason');
  const counter = document.getElementById('adminRejectReasonCount');
  if (!textarea || !counter) return;
  counter.textContent = `${textarea.value.length} / 255 ký tự`;
  updateAdminRejectFormState(adminRejectSubmitting);
}

function openAdminAppointmentRejectDialog(id, appointment) {
  adminRejectAppointmentId = String(id);
  document.getElementById('adminRejectAppointmentCode').textContent = appointment.appointmentCode || '';
  document.getElementById('adminRejectPatientName').textContent = appointment.patientName || '';
  document.getElementById('adminRejectDoctorName').textContent = appointment.doctorName || '';
  const appointmentTime = [
    formatAdminToastDate(appointment.appointmentDate),
    String(appointment.slotTime || '').slice(0, 5)
  ].filter(Boolean).join(' · ');
  document.getElementById('adminRejectAppointmentTime').textContent = appointmentTime;
  const form = document.getElementById('adminAppointmentRejectForm');
  form.reset();
  updateAdminRejectReasonCounter();
  const dialog = document.getElementById('adminAppointmentRejectDialog');
  if (!dialog.open) dialog.showModal();
  document.getElementById('adminRejectReason').focus();
}

async function submitAdminAppointmentReview(id, action, payload) {
  const buttons = [...document.querySelectorAll(`.admin-appointment-action[data-id="${CSS.escape(String(id))}"]`)];
  const actionButton = buttons.find(button => button.dataset.action === action);
  const originalLabel = actionButton?.textContent || '';
  buttons.forEach(button => { button.disabled = true; });
  if (actionButton) {
    actionButton.textContent = action === 'approve' ? 'Đang duyệt...' :
      action === 'reject' ? 'Đang từ chối...' :
      action === 'complete' ? 'Đang hoàn tất...' : 'Đang hủy...';
  }
  const status = document.getElementById('adminAppointmentsStatus');
  if (status) status.textContent = action === 'approve' ? 'Đang xác nhận lịch hẹn...' :
    action === 'reject' ? 'Đang từ chối lịch hẹn...' :
    action === 'complete' ? 'Đang hoàn tất lịch hẹn...' : 'Đang hủy lịch hẹn...';
  if (action === 'reject') updateAdminRejectFormState(true);
  let succeeded = false;
  try {
    const response = await apiRequest(`/admin/appointments/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    if (response.success === false) throw new Error(response.message || 'Không thể cập nhật lịch hẹn.');
    if (status) status.textContent = response.message || 'Đã cập nhật trạng thái.';
    knownPendingIds.delete(String(id));
    latestPendingAppointments = latestPendingAppointments.filter(appointment => String(appointment.id) !== String(id));
    updateAdminPendingBadge();
    syncAdminPendingAppointments();
    showAdminStatusToast(
      action === 'approve'
        ? 'Đã xác nhận lịch hẹn và xếp hàng gửi email cho bệnh nhân.'
        : action === 'reject'
          ? 'Đã từ chối lịch hẹn và xếp hàng gửi email thông báo cho bệnh nhân.'
          : action === 'complete'
            ? 'Đã đánh dấu lịch hẹn hoàn tất.'
            : 'Đã hủy lịch hẹn đã xác nhận.',
      'success'
    );
    if (action === 'reject') {
      updateAdminRejectFormState(false);
      document.getElementById('adminAppointmentRejectDialog').close();
      const statusFilter = document.getElementById('adminAppointmentStatusFilter');
      if (statusFilter.value === 'pending') statusFilter.value = 'all';
    }
    succeeded = true;
  } catch (error) {
    if (status) {
      status.textContent = error.message || 'Không thể xử lý yêu cầu.';
      status.setAttribute('role', 'alert');
    }
    showAdminStatusToast(
      error.message || (action === 'approve'
        ? 'Không thể xác nhận lịch hẹn, vui lòng thử lại.'
        : action === 'reject'
          ? 'Không thể từ chối lịch hẹn, vui lòng thử lại.'
          : action === 'complete'
            ? 'Không thể hoàn tất lịch hẹn.'
            : 'Không thể hủy lịch hẹn.'),
      'error'
    );
    if (action === 'reject') updateAdminRejectFormState(false);
  } finally {
    if (!succeeded) {
      buttons.forEach(button => { button.disabled = false; });
      if (actionButton) actionButton.textContent = originalLabel;
    }
    await loadAdminAppointments();
    await loadAdminDashboard();
  }
}

async function reviewAdminAppointment(id, action, appointment = {}) {
  if (action === 'complete' || action === 'cancel') {
    const title = action === 'complete' ? 'Hoàn tất lịch hẹn' : 'Hủy lịch hẹn';
    const message = action === 'complete'
      ? 'Xác nhận lịch hẹn đã hoàn tất?'
      : 'Xác nhận hủy lịch hẹn đã được xác nhận?';
    const confirmed = await window.showConfirmModal({
      title,
      message,
      appointmentCode: appointment.appointmentCode,
      patientName: appointment.patientName,
      confirmText: action === 'complete' ? 'Hoàn tất' : 'Hủy lịch',
      variant: action === 'cancel' ? 'danger' : 'primary'
    });
    if (!confirmed) return;
    await submitAdminAppointmentReview(id, action, {
      status: action === 'complete' ? 'completed' : 'cancelled',
      reason: action === 'cancel' ? 'Quản trị viên hủy lịch hẹn đã xác nhận.' : undefined
    });
    return;
  }
  if (action === 'reject') {
    openAdminAppointmentRejectDialog(id, appointment);
    return;
  }
  const confirmed = await window.showConfirmModal({
    title: 'Xác nhận lịch hẹn khám',
    message: 'Bạn có chắc chắn muốn xác nhận lịch hẹn này không?',
    appointmentCode: appointment.appointmentCode,
    patientName: appointment.patientName,
    confirmText: 'Xác nhận lịch hẹn',
    variant: 'primary'
  });
  if (!confirmed) return;
  await submitAdminAppointmentReview(id, 'approve', { status: 'confirmed' });
}

async function submitAdminAppointmentRejection(event) {
  event.preventDefault();
  const reason = document.getElementById('adminRejectReason').value.trim();
  if (!adminRejectAppointmentId || !reason || adminRejectSubmitting) return;
  await submitAdminAppointmentReview(adminRejectAppointmentId, 'reject', {
    status: 'rejected',
    reason
  });
}

async function loadAdminDoctors() {
  const tbody = document.getElementById('adminDoctorsBody');
  const status = document.getElementById('adminDoctorsStatus');
  if (!tbody || !status) return;

  status.setAttribute('role', 'status');
  status.textContent = 'Đang tải danh sách bác sĩ...';
  tbody.innerHTML = '';
  try {
    const response = await apiRequest('/admin/doctors');
    if (!Array.isArray(response.data)) throw new Error('Dữ liệu danh sách bác sĩ không hợp lệ.');
    const doctors = response.data;
    adminDoctorsById.clear();
    doctors.forEach(doctor => adminDoctorsById.set(String(doctor.id), doctor));
    if (!doctors.length) {
      status.textContent = '';
      tbody.innerHTML = '<tr><td colspan="6">Chưa có bác sĩ</td></tr>';
      return;
    }

    tbody.innerHTML = doctors.map(doctor => {
      const active = Number(doctor.is_active) === 1 && Number(doctor.user_active) !== 0;
      return `
        <tr>
          <td>${escapeAdminMarkup(doctor.display_name || doctor.full_name)}</td>
          <td>${escapeAdminMarkup(doctor.specialty_name)}</td>
          <td>${escapeAdminMarkup(doctor.email)}</td>
          <td>${escapeAdminMarkup(doctor.phone || '—')}</td>
          <td><span class="status-badge ${active ? 'badge-confirmed' : 'badge-cancelled'}">${active ? 'Hoạt động' : 'Tạm ngưng'}</span></td>
          <td>
            <button type="button" class="btn btn-light-outline admin-doctor-edit" data-id="${escapeAdminMarkup(doctor.id)}">Chỉnh sửa</button>
            <button type="button" class="btn ${active ? 'btn-light-outline' : 'btn-primary'} admin-doctor-status-action"
              data-id="${escapeAdminMarkup(doctor.id)}" data-active="${active ? '1' : '0'}">${active ? 'Tạm ngưng' : 'Kích hoạt'}</button>
          </td>
        </tr>
      `;
    }).join('');
    status.textContent = `Có ${doctors.length} bác sĩ.`;
  } catch (error) {
    status.setAttribute('role', 'alert');
    status.innerHTML = `${escapeAdminMarkup(error.message || 'Không thể tải danh sách bác sĩ.')} <button type="button" class="booking-retry" id="adminDoctorsRetry">Thử lại</button>`;
    console.error('Không thể tải danh sách bác sĩ quản trị:', error.message);
  }
}

async function loadAdminDoctorSpecialties() {
  const select = document.getElementById('adminDoctorSpecialty');
  const status = document.getElementById('adminDoctorSpecialtyStatus');
  const submitButton = document.getElementById('adminDoctorSubmitButton');
  if (!select || !status || !submitButton) return;

  select.disabled = true;
  submitButton.disabled = true;
  select.innerHTML = '<option value="">Đang tải chuyên khoa...</option>';
  status.setAttribute('role', 'status');
  status.textContent = '';
  try {
    const response = await apiRequest('/admin/specialties');
    if (!Array.isArray(response.data)) throw new Error('Dữ liệu chuyên khoa không hợp lệ.');
    const specialties = response.data.filter(item => item.is_active === undefined || Number(item.is_active) === 1);
    select.innerHTML = '<option value="">Chọn chuyên khoa</option>' + specialties.map(specialty =>
      `<option value="${escapeAdminMarkup(specialty.id)}">${escapeAdminMarkup(specialty.name)}</option>`
    ).join('');
    select.disabled = specialties.length === 0;
    submitButton.disabled = specialties.length === 0;
    if (!specialties.length) status.textContent = 'Chưa có chuyên khoa đang hoạt động để lựa chọn.';
  } catch (error) {
    select.innerHTML = '<option value="">Không thể tải chuyên khoa</option>';
    status.setAttribute('role', 'alert');
    status.innerHTML = `${escapeAdminMarkup(error.message || 'Không thể tải chuyên khoa.')} <button type="button" class="booking-retry" id="adminDoctorSpecialtiesRetry">Thử lại</button>`;
    console.error('Không thể tải danh sách chuyên khoa quản trị:', error.message);
  }
}

async function openAdminDoctorEdit(doctorId) {
  const doctor = adminDoctorsById.get(String(doctorId));
  if (!doctor) return;
  const dialog = document.getElementById('adminDoctorEditDialog');
  const form = document.getElementById('adminDoctorEditForm');
  form.dataset.doctorId = String(doctor.id);
  document.getElementById('adminDoctorEditName').value = doctor.full_name || '';
  document.getElementById('adminDoctorEditEmail').value = doctor.email || '';
  document.getElementById('adminDoctorEditDegree').value = doctor.degree || '';
  document.getElementById('adminDoctorEditPhone').value = doctor.phone || '';
  document.getElementById('adminDoctorEditRoom').value = doctor.room_number || '';
  document.getElementById('adminDoctorEditExperience').value = doctor.experience_years ?? 5;
  document.getElementById('adminDoctorEditBio').value = doctor.bio || '';
  document.getElementById('adminDoctorEditPassword').value = '';
  document.getElementById('adminDoctorEditError').hidden = true;
  const specialtySelect = document.getElementById('adminDoctorEditSpecialty');
  try {
    const response = await apiRequest('/admin/specialties');
    const specialties = (response.data || []).filter(item => Number(item.is_active) === 1);
    specialtySelect.innerHTML = specialties.map(item =>
      `<option value="${escapeAdminMarkup(item.id)}">${escapeAdminMarkup(item.name)}</option>`
    ).join('');
    specialtySelect.value = String(doctor.specialty_id);
  } catch (error) {
    specialtySelect.innerHTML = `<option value="${escapeAdminMarkup(doctor.specialty_id)}">${escapeAdminMarkup(doctor.specialty_name || 'Chuyên khoa hiện tại')}</option>`;
  }
  dialog.showModal();
  document.getElementById('adminDoctorEditName').focus();
}

async function submitAdminDoctorEdit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = document.getElementById('adminDoctorEditSubmit');
  const error = document.getElementById('adminDoctorEditError');
  const data = new FormData(form);
  const experience = Number(data.get('experience_years'));
  if (!Number.isInteger(experience) || experience < 0 || experience > 80) {
    error.textContent = 'Số năm kinh nghiệm phải từ 0 đến 80.';
    error.hidden = false;
    return;
  }
  if (data.get('password') && String(data.get('password')).length < 6) {
    error.textContent = 'Mật khẩu mới phải có ít nhất 6 ký tự.';
    error.hidden = false;
    return;
  }
  submitButton.disabled = true;
  error.hidden = true;
  try {
    const payload = {
      full_name: String(data.get('full_name')).trim(),
      email: String(data.get('email')).trim(),
      password: String(data.get('password') || '').trim(),
      specialty_id: Number(data.get('specialty_id')),
      degree: String(data.get('degree') || '').trim(),
      phone: String(data.get('phone')).trim(),
      room_number: String(data.get('room_number')).trim(),
      experience_years: experience,
      bio: String(data.get('bio') || '').trim()
    };
    const response = await apiRequest(`/admin/doctors/${encodeURIComponent(form.dataset.doctorId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    document.getElementById('adminDoctorEditDialog').close();
    document.getElementById('adminDoctorsNotice').textContent = response.message || 'Cập nhật hồ sơ bác sĩ thành công.';
    await loadAdminDoctors();
  } catch (err) {
    error.textContent = err.message || 'Không thể cập nhật hồ sơ bác sĩ.';
    error.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
}

async function toggleAdminDoctorStatus(button) {
  const id = button.dataset.id;
  const isActive = button.dataset.active === '1';
  if (isActive && !await window.showConfirmModal({
    title: 'Tạm ngưng bác sĩ',
    message: 'Bác sĩ này sẽ không còn được chọn khi bệnh nhân đặt lịch. Bạn có muốn tiếp tục không?',
    confirmText: 'Tạm ngưng'
  })) return;

  button.disabled = true;
  const notice = document.getElementById('adminDoctorsNotice');
  notice.setAttribute('role', 'status');
  notice.textContent = isActive ? 'Đang tạm ngưng bác sĩ...' : 'Đang kích hoạt bác sĩ...';
  try {
    const response = await apiRequest(`/admin/doctors/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: isActive ? 0 : 1 })
    });
    await loadAdminDoctors();
    notice.textContent = response.message || 'Đã cập nhật trạng thái bác sĩ.';
  } catch (error) {
    notice.setAttribute('role', 'alert');
    notice.textContent = error.message || 'Không thể cập nhật trạng thái bác sĩ.';
    console.error('Không thể cập nhật trạng thái bác sĩ:', error.message);
  }
}

async function createAdminDoctor(event) {
  event.preventDefault();
  const form = document.getElementById('adminDoctorForm');
  const errorMessage = document.getElementById('adminDoctorFormError');
  const submitButton = document.getElementById('adminDoctorSubmitButton');
  const notice = document.getElementById('adminDoctorsNotice');
  const formData = new FormData(form);
  const payload = {
    full_name: formData.get('full_name').trim(),
    email: formData.get('email').trim(),
    password: formData.get('password'),
    specialty_id: formData.get('specialty_id'),
    phone: formData.get('phone').trim(),
    room_number: formData.get('room_number').trim(),
    degree: String(formData.get('degree') || '').trim(),
    experience_years: Number(formData.get('experience_years') || 5),
    bio: String(formData.get('bio') || '').trim()
  };

  errorMessage.hidden = true;
  errorMessage.textContent = '';
  submitButton.disabled = true;
  try {
    const response = await apiRequest('/admin/doctors', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    form.reset();
    form.hidden = true;
    adminScheduleDoctorsLoaded = false;
    notice.setAttribute('role', 'status');
    notice.textContent = response.message || 'Thêm bác sĩ thành công.';
    await loadAdminDoctors();
  } catch (error) {
    errorMessage.textContent = error.message || 'Không thể tạo bác sĩ.';
    errorMessage.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
}

async function loadAdminAccounts() {
  const tbody = document.getElementById('adminAccountsBody');
  const status = document.getElementById('adminAccountsStatus');
  if (!tbody || !status) return;
  status.textContent = 'Đang tải danh sách tài khoản...';
  try {
    const response = await apiRequest('/admin/users');
    const users = (response.data?.users || []).filter(user => {
      const role = document.getElementById('adminAccountRoleFilter')?.value || 'all';
      const search = (document.getElementById('adminAccountSearch')?.value || '').trim().toLowerCase();
      return (role === 'all' || user.role === role) &&
        (!search || String(user.full_name || '').toLowerCase().includes(search) ||
          String(user.email || '').toLowerCase().includes(search));
    });
    tbody.innerHTML = users.map(user => `
      <tr>
        <td>${escapeAdminMarkup(user.id)}</td>
        <td>${escapeAdminMarkup(user.full_name)}</td>
        <td>${escapeAdminMarkup(user.email)}</td>
        <td>${escapeAdminMarkup(user.role === 'admin' ? 'Quản trị viên' : 'Bác sĩ')}</td>
        <td><span class="status-badge ${Number(user.is_active) === 1 ? 'badge-confirmed' : 'badge-cancelled'}">${Number(user.is_active) === 1 ? 'Hoạt động' : 'Tạm ngưng'}</span></td>
        <td>${escapeAdminMarkup(formatAdminDate(user.created_at))}</td>
      </tr>
    `).join('') || '<tr><td colspan="6">Không có tài khoản phù hợp.</td></tr>';
    const patientCount = Array.isArray(response.data?.patients) ? response.data.patients.length : 0;
    status.textContent = `Có ${users.length} tài khoản đăng nhập và ${patientCount} hồ sơ bệnh nhân.`;
  } catch (error) {
    status.textContent = error.message || 'Không thể tải danh sách tài khoản.';
  }
}

async function submitAdminPassword(event) {
  event.preventDefault();
  const current = document.getElementById('adminPasswordCurrent').value;
  const next = document.getElementById('adminPasswordNew').value;
  const confirm = document.getElementById('adminPasswordConfirm').value;
  const message = document.getElementById('adminPasswordMessage');
  const submit = document.getElementById('adminPasswordSubmit');
  if (next.length < 6) {
    message.textContent = 'Mật khẩu mới phải có ít nhất 6 ký tự.';
    return;
  }
  if (next !== confirm) {
    message.textContent = 'Xác nhận mật khẩu không khớp.';
    return;
  }
  submit.disabled = true;
  try {
    await apiRequest('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword: current, newPassword: next })
    });
    document.getElementById('adminPasswordForm').reset();
    message.textContent = 'Đổi mật khẩu thành công.';
  } catch (error) {
    message.textContent = error.message || 'Không thể đổi mật khẩu.';
  } finally {
    submit.disabled = false;
  }
}

function switchAdminTab(tab, el) {
  document.querySelectorAll('.admin-sidebar .sidebar-menu a').forEach(link => link.classList.remove('active'));
  if (el) el.classList.add('active');
  const titles = {
    dashboard: 'Tổng quan',
    appointments: 'Quản lý lịch hẹn',
    specialties: 'Quản lý chuyên khoa',
    doctors: 'Quản lý bác sĩ',
    schedules: 'Quản lý lịch trực',
    accounts: 'Danh sách tài khoản'
  };
  const descriptions = {
    dashboard: 'Thống kê hoạt động trong hệ thống',
    appointments: 'Theo dõi và xử lý các yêu cầu đặt lịch.',
    specialties: 'Thêm mới, chỉnh sửa, tạm ngưng hoặc xóa chuyên khoa của phòng khám.',
    doctors: 'Quản lý thông tin và trạng thái hoạt động của bác sĩ.',
    schedules: 'Theo dõi ca trực được thêm theo ngày của bác sĩ.',
    accounts: 'Xem tài khoản quản trị và bác sĩ; dữ liệu bệnh nhân được hiển thị riêng.'
  };
  document.getElementById('adminPageTitle').textContent = titles[tab] || 'Tổng quan';
  document.getElementById('adminPageDescription').textContent = descriptions[tab] || descriptions.dashboard;
  const isAppointments = tab === 'appointments';
  const isSpecialties = tab === 'specialties';
  const isDoctors = tab === 'doctors';
  const isSchedules = tab === 'schedules';
  const isAccounts = tab === 'accounts';
  document.getElementById('adminDashboardContent').hidden = isAppointments || isSpecialties || isDoctors || isSchedules || isAccounts;
  document.getElementById('adminAppointmentsPanel').hidden = !isAppointments;
  document.getElementById('adminSpecialtiesPanel').hidden = !isSpecialties;
  document.getElementById('adminDoctorsPanel').hidden = !isDoctors;
  document.getElementById('adminSchedulesPanel').hidden = !isSchedules;
  document.getElementById('adminAccountsPanel').hidden = !isAccounts;
  if (isAppointments) loadAdminAppointments();
  if (isSpecialties) loadAdminSpecialties();
  if (isDoctors) loadAdminDoctors();
  if (isSchedules) {
    loadAdminScheduleDoctors();
    loadAdminShifts();
  }
  if (isAccounts) loadAdminAccounts();
  if (tab === 'dashboard') {
    loadAdminDashboard();
  } else {
    adminDashboardRequestId += 1;
    destroyAdminDashboardCharts();
  }
}

async function openAdminPasswordDialog() {
  document.getElementById('adminPasswordForm').reset();
  document.getElementById('adminPasswordMessage').textContent = '';
  document.getElementById('adminPasswordDialog').showModal();
  document.getElementById('adminPasswordCurrent').focus();
}

function initAdminDashboard() {
  loadAdminDashboard();
  initializeAdminNotifications();
  const today = new Date();
  const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  document.getElementById('adminScheduleWeekStart').value = adminDateToISO(weekStart);
  document.getElementById('adminScheduleWeekEnd').value = adminDateToISO(weekEnd);
  document.getElementById('adminScheduleCreateDate').value = adminDateToISO(today);

  document.getElementById('adminChangePasswordButton')?.addEventListener('click', openAdminPasswordDialog);
  document.getElementById('adminPasswordForm')?.addEventListener('submit', submitAdminPassword);
  document.getElementById('adminPasswordCancel')?.addEventListener('click', () => {
    document.getElementById('adminPasswordDialog').close();
  });
  document.getElementById('adminAccountRoleFilter')?.addEventListener('change', loadAdminAccounts);
  document.getElementById('adminAccountSearch')?.addEventListener('input', () => {
    window.clearTimeout(window.adminAccountSearchTimer);
    window.adminAccountSearchTimer = window.setTimeout(loadAdminAccounts, 250);
  });

  document.getElementById('adminAppointmentsRefresh')?.addEventListener('click', loadAdminAppointments);
  document.getElementById('adminAppointmentStatusFilter')?.addEventListener('change', loadAdminAppointments);
  document.getElementById('adminAppointmentSearch')?.addEventListener('input', () => {
    window.clearTimeout(window.adminAppointmentSearchTimer);
    window.adminAppointmentSearchTimer = window.setTimeout(loadAdminAppointments, 250);
  });
  document.getElementById('adminAppointmentsManagerBody')?.addEventListener('click', event => {
    const button = event.target.closest('.admin-appointment-action');
    if (button) reviewAdminAppointment(button.dataset.id, button.dataset.action, {
      appointmentCode: button.dataset.appointmentCode,
      patientName: button.dataset.patientName,
      doctorName: button.dataset.doctorName,
      appointmentDate: button.dataset.appointmentDate,
      slotTime: button.dataset.slotTime
    });
  });
  const rejectDialog = document.getElementById('adminAppointmentRejectDialog');
  document.getElementById('adminRejectReason')?.addEventListener('input', updateAdminRejectReasonCounter);
  document.getElementById('adminAppointmentRejectForm')?.addEventListener('submit', submitAdminAppointmentRejection);
  document.getElementById('adminAppointmentRejectClose')?.addEventListener('click', () => {
    if (!adminRejectSubmitting) rejectDialog.close();
  });
  document.getElementById('adminAppointmentRejectCancel')?.addEventListener('click', () => {
    if (!adminRejectSubmitting) rejectDialog.close();
  });
  rejectDialog?.addEventListener('cancel', event => {
    if (adminRejectSubmitting) event.preventDefault();
  });
  rejectDialog?.addEventListener('close', () => {
    adminRejectAppointmentId = null;
    document.getElementById('adminAppointmentRejectForm').reset();
    updateAdminRejectReasonCounter();
  });

  document.getElementById('adminSpecialtyAddButton')?.addEventListener('click', () => {
    const form = document.getElementById('adminSpecialtyForm');
    const errorMessage = document.getElementById('adminSpecialtyFormError');
    form.hidden = false;
    errorMessage.hidden = true;
    errorMessage.textContent = '';
    document.getElementById('adminSpecialtiesNotice').textContent = '';
    form.elements.name.focus();
  });
  document.getElementById('adminSpecialtyCancelButton')?.addEventListener('click', () => {
    const form = document.getElementById('adminSpecialtyForm');
    form.reset();
    form.hidden = true;
    document.getElementById('adminSpecialtyFormError').hidden = true;
  });
  document.getElementById('adminSpecialtyForm')?.addEventListener('submit', createAdminSpecialty);
  document.getElementById('adminSpecialtiesBody')?.addEventListener('click', event => {
    const editButton = event.target.closest('.admin-specialty-edit');
    if (editButton) {
      openAdminSpecialtyEdit(editButton.dataset.id);
      return;
    }
    const toggleButton = event.target.closest('.admin-specialty-toggle');
    if (toggleButton) {
      toggleAdminSpecialtyStatus(toggleButton);
      return;
    }
    const deleteButton = event.target.closest('.admin-specialty-delete');
    if (deleteButton) deleteAdminSpecialty(deleteButton.dataset.id);
  });
  document.getElementById('adminSpecialtyEditForm')?.addEventListener('submit', updateAdminSpecialty);
  document.getElementById('adminSpecialtyEditCancel')?.addEventListener('click', () => {
    document.getElementById('adminSpecialtyEditDialog').close();
  });
  document.getElementById('adminSpecialtiesStatus')?.addEventListener('click', event => {
    if (event.target.id === 'adminSpecialtiesRetry') loadAdminSpecialties();
  });

  document.getElementById('adminDoctorAddButton')?.addEventListener('click', () => {
    const form = document.getElementById('adminDoctorForm');
    const errorMessage = document.getElementById('adminDoctorFormError');
    form.hidden = false;
    errorMessage.hidden = true;
    errorMessage.textContent = '';
    document.getElementById('adminDoctorsNotice').textContent = '';
    loadAdminDoctorSpecialties();
    form.elements.full_name.focus();
  });
  document.getElementById('adminDoctorCancelButton')?.addEventListener('click', () => {
    const form = document.getElementById('adminDoctorForm');
    form.reset();
    form.hidden = true;
    document.getElementById('adminDoctorFormError').hidden = true;
  });
  document.getElementById('adminDoctorForm')?.addEventListener('submit', createAdminDoctor);
  document.getElementById('adminDoctorsBody')?.addEventListener('click', event => {
    const editButton = event.target.closest('.admin-doctor-edit');
    if (editButton) {
      openAdminDoctorEdit(editButton.dataset.id);
      return;
    }
    const button = event.target.closest('.admin-doctor-status-action');
    if (button) toggleAdminDoctorStatus(button);
  });
  document.getElementById('adminDoctorEditForm')?.addEventListener('submit', submitAdminDoctorEdit);
  document.getElementById('adminDoctorEditCancel')?.addEventListener('click', () => {
    document.getElementById('adminDoctorEditDialog').close();
  });
  document.getElementById('adminDoctorsStatus')?.addEventListener('click', event => {
    if (event.target.id === 'adminDoctorsRetry') loadAdminDoctors();
  });
  document.getElementById('adminDoctorSpecialtyStatus')?.addEventListener('click', event => {
    if (event.target.id === 'adminDoctorSpecialtiesRetry') loadAdminDoctorSpecialties();
  });

  document.getElementById('adminScheduleLoadButton')?.addEventListener('click', loadAdminShifts);
  document.getElementById('adminScheduleCreateForm')?.addEventListener('submit', createAdminShift);
  document.getElementById('adminSchedulesBody')?.addEventListener('click', event => {
    const editButton = event.target.closest('.admin-shift-edit');
    if (editButton) {
      openAdminShiftEdit(editButton.dataset.id);
      return;
    }
    const deleteButton = event.target.closest('.admin-shift-delete');
    if (deleteButton) deleteAdminShift(deleteButton.dataset.id);
  });
  document.getElementById('adminShiftEditForm')?.addEventListener('submit', updateAdminShift);
  document.getElementById('adminShiftEditCancel')?.addEventListener('click', () => {
    document.getElementById('adminShiftEditDialog').close();
  });
  document.getElementById('adminScheduleDoctorsStatus')?.addEventListener('click', event => {
    if (event.target.id === 'adminScheduleDoctorsRetry') loadAdminScheduleDoctors();
  });
  document.getElementById('adminSchedulesStatus')?.addEventListener('click', event => {
    if (event.target.id === 'adminShiftsRetry') loadAdminShifts();
  });
  window.setInterval(() => {
    if (!document.getElementById('adminAppointmentsPanel')?.hidden) loadAdminAppointments();
  }, 30 * 1000);
  syncAdminPendingAppointments();
  adminPendingSyncTimer = window.setInterval(syncAdminPendingAppointments, 10000);
}

document.addEventListener('DOMContentLoaded', initAdminDashboard);