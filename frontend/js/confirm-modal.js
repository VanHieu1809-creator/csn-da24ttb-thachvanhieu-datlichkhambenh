function createAppointmentSummary(settings) {
  const appointmentCode = String(settings.appointmentCode || '').trim();
  const patientName = String(settings.patientName || '').trim();
  if (!appointmentCode && !patientName) return null;

  const summary = document.createElement('div');
  summary.className = 'confirm-modal-summary';
  if (appointmentCode) {
    const codeRow = document.createElement('p');
    const codeLabel = document.createElement('span');
    codeLabel.textContent = 'Mã lịch hẹn';
    const codeValue = document.createElement('strong');
    codeValue.textContent = appointmentCode;
    codeRow.append(codeLabel, codeValue);
    summary.appendChild(codeRow);
  }
  if (patientName) {
    const patientRow = document.createElement('p');
    const patientLabel = document.createElement('span');
    patientLabel.textContent = 'Bệnh nhân';
    const patientValue = document.createElement('strong');
    patientValue.textContent = patientName;
    patientRow.append(patientLabel, patientValue);
    summary.appendChild(patientRow);
  }
  return summary;
}

function createConfirmModalShell(settings, titleId, messageId) {
  const overlay = document.createElement('div');
  overlay.className = 'confirm-modal-overlay';

  const dialog = document.createElement('section');
  dialog.className = 'confirm-modal';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', titleId);
  if (messageId) dialog.setAttribute('aria-describedby', messageId);

  const header = document.createElement('div');
  header.className = 'confirm-modal-header';
  const title = document.createElement('h2');
  title.id = titleId;
  title.textContent = settings.title || 'Xác nhận thao tác';
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'confirm-modal-close';
  closeButton.setAttribute('aria-label', 'Đóng hộp thoại');
  closeButton.textContent = '×';
  header.append(title, closeButton);

  dialog.appendChild(header);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  return { overlay, dialog, closeButton };
}

function resolveModalOnClose(overlay, closeButton, focusedElement, resolve, closeValue) {
  let resolved = false;
  const finish = value => {
    if (resolved) return;
    resolved = true;
    document.removeEventListener('keydown', onKeyDown);
    overlay.remove();
    if (focusedElement && typeof focusedElement.focus === 'function') focusedElement.focus();
    resolve(value);
  };
  const onKeyDown = event => {
    if (event.key === 'Escape') finish(closeValue);
  };
  closeButton.addEventListener('click', () => finish(closeValue));
  overlay.addEventListener('click', event => {
    if (event.target === overlay) finish(closeValue);
  });
  document.addEventListener('keydown', onKeyDown);
  return finish;
}

window.showConfirmModal = function showConfirmModal(options) {
  const settings = options || {};
  const { overlay, dialog, closeButton } = createConfirmModalShell(
    settings,
    'confirmModalTitle',
    'confirmModalMessage'
  );
  const content = document.createElement('div');
  content.className = 'confirm-modal-content';
  const message = document.createElement('p');
  message.id = 'confirmModalMessage';
  message.textContent = settings.message || 'Bạn có chắc chắn muốn tiếp tục?';
  content.appendChild(message);
  const summary = createAppointmentSummary(settings);
  if (summary) content.appendChild(summary);

  const actions = document.createElement('div');
  actions.className = 'confirm-modal-actions';
  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'confirm-modal-button confirm-modal-cancel';
  cancelButton.textContent = 'Hủy bỏ';
  const confirmButton = document.createElement('button');
  confirmButton.type = 'button';
  confirmButton.className = `confirm-modal-button confirm-modal-submit${settings.variant === 'danger' ? ' is-danger' : ''}`;
  confirmButton.textContent = settings.confirmText || 'Xác nhận';
  actions.append(cancelButton, confirmButton);
  dialog.append(content, actions);

  const previouslyFocused = document.activeElement;
  return new Promise(resolve => {
    const finish = resolveModalOnClose(overlay, closeButton, previouslyFocused, resolve, false);
    cancelButton.addEventListener('click', () => finish(false));
    confirmButton.addEventListener('click', () => finish(true));
    confirmButton.focus();
  });
};

window.showPromptModal = function showPromptModal(options) {
  const settings = options || {};
  const { overlay, dialog, closeButton } = createConfirmModalShell(
    settings,
    'promptModalTitle',
    'promptModalReason'
  );
  const content = document.createElement('div');
  content.className = 'confirm-modal-content';
  const summary = createAppointmentSummary(settings);
  if (summary) content.appendChild(summary);

  const field = document.createElement('div');
  field.className = 'confirm-modal-prompt-field';
  const label = document.createElement('label');
  label.htmlFor = 'promptModalReason';
  label.textContent = settings.label || 'Lý do từ chối *';
  const textarea = document.createElement('textarea');
  textarea.id = 'promptModalReason';
  textarea.rows = 3;
  textarea.placeholder = settings.placeholder || 'Nhập lý do từ chối để thông báo đến bệnh nhân...';
  textarea.setAttribute('aria-required', 'true');
  textarea.setAttribute('aria-describedby', 'promptModalError');
  const error = document.createElement('p');
  error.id = 'promptModalError';
  error.className = 'confirm-modal-prompt-error';
  error.setAttribute('role', 'alert');
  error.hidden = true;
  field.append(label, textarea, error);
  content.appendChild(field);

  const actions = document.createElement('div');
  actions.className = 'confirm-modal-actions';
  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'confirm-modal-button confirm-modal-cancel';
  cancelButton.textContent = 'Hủy bỏ';
  const confirmButton = document.createElement('button');
  confirmButton.type = 'button';
  confirmButton.className = 'confirm-modal-button confirm-modal-submit is-danger';
  confirmButton.textContent = settings.confirmText || 'Xác nhận từ chối';
  actions.append(cancelButton, confirmButton);
  dialog.append(content, actions);

  const previouslyFocused = document.activeElement;
  return new Promise(resolve => {
    const finish = resolveModalOnClose(overlay, closeButton, previouslyFocused, resolve, null);
    const submit = () => {
      const value = textarea.value.trim();
      if (!value) {
        error.textContent = 'Vui lòng nhập lý do từ chối.';
        error.hidden = false;
        textarea.setAttribute('aria-invalid', 'true');
        textarea.focus();
        return;
      }
      finish(value);
    };
    cancelButton.addEventListener('click', () => finish(null));
    confirmButton.addEventListener('click', submit);
    textarea.addEventListener('input', () => {
      if (!textarea.value.trim()) return;
      error.hidden = true;
      error.textContent = '';
      textarea.removeAttribute('aria-invalid');
    });
    textarea.focus();
  });
};
