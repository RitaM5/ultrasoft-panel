import Swal from 'sweetalert2';

// Modern confirm dialog. Usage: if (!(await confirmBox({ title, text, confirmText, tone }))) return;
// tone: 'danger' (red, delete/cancel) | 'success' (green, renew/reactivate) | 'primary'
const TONES = {
  danger:  { icon: 'warning',  btn: '#dc2626' },
  success: { icon: 'question', btn: '#059669' },
  primary: { icon: 'question', btn: '#4f46e5' },
};

export async function confirmBox({ title = 'Are you sure?', text = '', confirmText = 'Yes', cancelText = 'Cancel', tone = 'primary' } = {}) {
  const t = TONES[tone] || TONES.primary;
  const r = await Swal.fire({
    title, text, icon: t.icon,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: t.btn,
    cancelButtonColor: '#64748b',
    reverseButtons: true,
    focusCancel: tone === 'danger',
    customClass: { popup: 'rounded-2xl', confirmButton: 'rounded-lg', cancelButton: 'rounded-lg' },
  });
  return r.isConfirmed;
}
