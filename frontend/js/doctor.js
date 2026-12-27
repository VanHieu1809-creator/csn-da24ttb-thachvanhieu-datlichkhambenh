function escapeDoctorScheduleMarkup(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function formatDoctorScheduleDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value || '—');
}

function doctorAppointmentStatus(status) {
  const states = {
    pending: ['Chờ duyệt', 'badge-pending'],
    confirmed: ['Đã xác nhận', 'badge-confirmed'],
    completed: ['Đã hoàn tất', 'badge-completed'],
    cancelled: ['Đã hủy', 'badge-cancelled'],
    rejected: ['Bị từ chối', 'badge-cancelled'],
    expired: ['Hết hạn', 'badge-cancelled']
  };
  return states[status] || ['Không xác định', 'badge-cancelled'];
}

async function loadDoctorDashboard() {
  try {
    const response = await apiRequest('/doctor/dashboard');
    const data = response.data || {};
    const stats = data.stats || {};
    document.getElementById('doctorTotalAppointments').textContent = stats.total_appointments ?? 0;
    document.getElementById('doctorTodayAppointments').textContent = stats.today_total ?? 0;
    document.getElementById('doctorPendingAppointments').textContent = stats.pending_count ?? 0;
    document.getElementById('doctorConfirmedAppointments').textContent = stats.confirmed_count ?? 0;
    const shifts = Array.isArray(data.upcoming_shifts) ? data.upcoming_shifts : [];
    document.getElementById('doctorUpcomingShifts').textContent = shifts.length
      ? shifts.map(shift =>
          `${formatDoctorScheduleDate(shift.shift_date)} · ${String(shift.start_time).slice(0,5)}–${String(shift.end_time).slice(0,5)}`
        ).join(' | ')
      : 'Hiện chưa có ca trực sắp tới.';
  } catch (error) {
    if (error.status === 401 || error.status === 403) return;
    document.getElementById('doctorUpcomingShifts').textContent = 'Không thể tải dữ liệu tổng quan.';
  }
}

async function loadDoctorAppointments() {
  const tbody = document.getElementById('doctorScheduleBody');
  const status = document.getElementById('doctorListStatus');
  if (!tbody || !status) return;
  const params = new URLSearchParams();
  const date = document.getElementById('doctorFilterDate').value;
  const state = document.getElementById('doctorFilterStatus').value;
  const search = document.getElementById('doctorFilterSearch').value.trim();
  if (date) params.set('date', date);
  if (state && state !== 'all') params.set('status', state);
  if (search) params.set('search', search);
  status.textContent = 'Đang tải lịch khám...';
  tbody.innerHTML = '';
  try {
    const response = await apiRequest(`/doctor/appointments${params.size ? `?${params}` : ''}`);
    const appointments = Array.isArray(response.data) ? response.data : [];
    tbody.innerHTML = appointments.map(item => {
      const badge = doctorAppointmentStatus(item.status);
      const time = `${String(item.slot_time || '').slice(0,5)} - ${String(item.end_time || '').slice(0,5)}`;
      const actions = item.status === 'confirmed'
        ? `<button type="button" class="btn btn-primary doctor-appointment-action" data-action="completed" data-id="${escapeDoctorScheduleMarkup(item.id)}">Hoàn tất</button>
           <button type="button" class="btn btn-light-outline doctor-appointment-action" data-action="cancelled" data-id="${escapeDoctorScheduleMarkup(item.id)}">Hủy lịch</button>`
        : '—';
      return `<tr>
        <td><strong>${escapeDoctorScheduleMarkup(item.appointment_code)}</strong></td>
        <td>${escapeDoctorScheduleMarkup(item.patient_name)}</td>
        <td>${escapeDoctorScheduleMarkup(item.patient_phone || '—')}</td>
        <td>${escapeDoctorScheduleMarkup(time)} · ${escapeDoctorScheduleMarkup(formatDoctorScheduleDate(item.appointment_date))}</td>
        <td>${escapeDoctorScheduleMarkup(item.reason || item.doctor_notes || '—')}</td>
        <td><span class="status-badge ${badge[1]}">${badge[0]}</span></td>
        <td>${actions}</td>
      </tr>`;
    }).join('') || '<tr><td colspan="7">Không có lịch hẹn phù hợp.</td></tr>';
    status.textContent = appointments.length ? `Có ${appointments.length} lịch hẹn.` : 'Không có dữ liệu.';
  } catch (error) {
    if (error.status === 401 || error.status === 403) return;
    status.textContent = error.message || 'Không thể tải danh sách lịch hẹn.';
  }
}

async function updateDoctorAppointmentStatus(id, status) {
  const title = status === 'completed' ? 'Hoàn tất lịch hẹn' : 'Hủy lịch hẹn';
  const confirmed = await window.showConfirmModal
    ? await window.showConfirmModal({ title, message: 'Bạn có chắc chắn muốn thay đổi trạng thái lịch hẹn này không?', confirmText: title, variant: status === 'cancelled' ? 'danger' : 'primary' })
    : window.confirm(title);
  if (!confirmed) return;
  try {
    await apiRequest(`/doctor/appointments/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    await Promise.all([loadDoctorDashboard(), loadDoctorAppointments()]);
  } catch (error) {
    document.getElementById('doctorListStatus').textContent = error.message || 'Không thể cập nhật lịch hẹn.';
  }
}

async function submitDoctorPassword(event) {
  event.preventDefault();
  const current = document.getElementById('doctorPasswordCurrent').value;
  const next = document.getElementById('doctorPasswordNew').value;
  const confirm = document.getElementById('doctorPasswordConfirm').value;
  const message = document.getElementById('doctorPasswordMessage');
  const submit = document.getElementById('doctorPasswordSubmit');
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
    document.getElementById('doctorPasswordForm').reset();
    message.textContent = 'Đổi mật khẩu thành công.';
  } catch (error) {
    message.textContent = error.message || 'Không thể đổi mật khẩu.';
  } finally {
    submit.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadDoctorDashboard();
  loadDoctorAppointments();
  document.getElementById('doctorFilterDate')?.addEventListener('change', loadDoctorAppointments);
  document.getElementById('doctorFilterStatus')?.addEventListener('change', loadDoctorAppointments);
  document.getElementById('doctorFilterSearch')?.addEventListener('input', () => {
    clearTimeout(window.doctorSearchTimer);
    window.doctorSearchTimer = setTimeout(loadDoctorAppointments, 250);
  });
  document.getElementById('doctorResetFilters')?.addEventListener('click', () => {
    document.getElementById('doctorFilterDate').value = '';
    document.getElementById('doctorFilterStatus').value = 'all';
    document.getElementById('doctorFilterSearch').value = '';
    loadDoctorAppointments();
  });
  document.getElementById('doctorScheduleBody')?.addEventListener('click', event => {
    const button = event.target.closest('.doctor-appointment-action');
    if (button) updateDoctorAppointmentStatus(button.dataset.id, button.dataset.action);
  });
  document.getElementById('doctorChangePasswordButton')?.addEventListener('click', () => {
    document.getElementById('doctorPasswordForm').reset();
    document.getElementById('doctorPasswordMessage').textContent = '';
    document.getElementById('doctorPasswordDialog').showModal();
  });
  document.getElementById('doctorPasswordForm')?.addEventListener('submit', submitDoctorPassword);
  document.getElementById('doctorPasswordCancel')?.addEventListener('click', () => {
    document.getElementById('doctorPasswordDialog').close();
  });
});
