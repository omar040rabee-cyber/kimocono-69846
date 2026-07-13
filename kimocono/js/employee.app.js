// ============================================================
// employee.app.js - النسخة المحدّثة الكاملة
// تدعم صورة منفصلة لكل من الحضور والانصراف
// ============================================================

import { loginUser, logoutUser, onAuthChange, isAdmin } from './auth.service.js';
import { recordAttendance, hasAttendanceToday } from './attendance.service.js';
import { showMessage, setButtonState, initImagePreview, toggleLoader } from './ui.helpers.js';

// --- متغيرات الحالة ---
let currentUser = null;
let currentEmployeeData = null;

/**
 * تهيئة صفحة الموظف عند تحميل DOM
 */
const initEmployeePage = () => {
  // معاينة صورة الحضور
  initImagePreview('attendance-image', 'image-preview');
  // معاينة صورة الانصراف
  initImagePreview('checkout-image', 'checkout-preview');

  // مراقبة حالة تسجيل الدخول
  onAuthChange(async (user) => {
    if (user && !isAdmin(user)) {
      currentUser = user;
      showSection('attendance-section');
      await loadEmployeeStatus(user);
    } else if (user && isAdmin(user)) {
      window.location.href = 'admin.html';
    } else {
      currentUser = null;
      currentEmployeeData = null;
      showSection('login-section');
    }
  });

  // مستمعي الأحداث
  document.getElementById('login-form')?.addEventListener('submit', handleLogin);
  document.getElementById('checkin-btn')?.addEventListener('click', () => handleAttendance('check-in'));
  document.getElementById('checkout-btn')?.addEventListener('click', () => handleAttendance('check-out'));
  document.getElementById('logout-btn')?.addEventListener('click', handleLogout);
};

/**
 * إظهار قسم معين وإخفاء الآخر
 */
const showSection = (sectionId) => {
  document.getElementById('login-section').style.display   = sectionId === 'login-section'      ? 'block' : 'none';
  document.getElementById('attendance-section').style.display = sectionId === 'attendance-section' ? 'block' : 'none';
};

/**
 * معالجة تسجيل الدخول
 */
const handleLogin = async (e) => {
  e.preventDefault();
  const email    = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (!email || !password) {
    showMessage('يرجى إدخال البريد الإلكتروني وكلمة المرور.', 'error');
    return;
  }

  setButtonState('login-btn', true, '⏳ جاري الدخول...');

  try {
    const result = await loginUser(email, password);
    currentEmployeeData = result.employeeData || null;

    if (result.role === 'admin') {
      window.location.href = 'admin.html';
      return;
    }
    // onAuthChange سيتولى عرض قسم الحضور
  } catch (error) {
    const msgs = {
      'auth/invalid-credential':      'البريد أو كلمة المرور غير صحيحة.',
      'auth/user-not-found':          'لا يوجد حساب بهذا البريد.',
      'auth/wrong-password':          'كلمة المرور غير صحيحة.',
      'auth/too-many-requests':       'تم تجاوز عدد المحاولات. حاول لاحقاً.',
      'auth/network-request-failed':  'خطأ في الاتصال بالإنترنت.'
    };
    showMessage(msgs[error.code] || error.message || 'حدث خطأ. حاول مرة أخرى.', 'error');
    setButtonState('login-btn', false, '', '🔑 دخول');
  }
};

/**
 * تحميل وتحديث حالة أزرار الحضور (القفل اليومي)
 */
const loadEmployeeStatus = async (user) => {
  const statusEl   = document.getElementById('today-status');
  const nameEl     = document.getElementById('employee-name');

  if (statusEl) statusEl.textContent = '⏳ جاري الفحص...';

  // عرض الاسم
  if (nameEl) {
    nameEl.textContent = currentEmployeeData?.name || user.email.split('@')[0];
  }

  try {
    const [checkedIn, checkedOut] = await Promise.all([
      hasAttendanceToday(user.uid, 'check-in'),
      hasAttendanceToday(user.uid, 'check-out')
    ]);

    // ---- زر الحضور ----
    const checkinBtn = document.getElementById('checkin-btn');
    if (checkinBtn) {
      checkinBtn.disabled    = checkedIn;
      checkinBtn.textContent = checkedIn ? '✅ تم تسجيل الحضور اليوم' : '🟢 تسجيل حضور';
      checkinBtn.classList.toggle('btn-locked', checkedIn);
    }

    // ---- زر الانصراف ----
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
      // لا يمكن تسجيل الانصراف قبل الحضور
      const checkoutDisabled = checkedOut || !checkedIn;
      checkoutBtn.disabled    = checkoutDisabled;
      checkoutBtn.textContent = checkedOut ? '✅ تم تسجيل الانصراف اليوم' : '🔴 تسجيل انصراف';
      checkoutBtn.classList.toggle('btn-locked', checkoutDisabled);
    }

    // ---- رسالة الحالة ----
    if (statusEl) {
      if (checkedIn && checkedOut)   statusEl.textContent = '✅ أتممت يوم عملك بنجاح';
      else if (checkedIn)            statusEl.textContent = '🟡 أنت في الدوام — سجّل انصرافك لاحقاً';
      else                           statusEl.textContent = '⭕ لم تسجل حضورك بعد';
    }

  } catch (err) {
    showMessage('تعذر جلب حالة الحضور: ' + err.message, 'error');
    if (statusEl) statusEl.textContent = '❌ خطأ في الجلب';
  }
};

/**
 * معالجة تسجيل الحضور أو الانصراف
 * @param {'check-in'|'check-out'} type
 */
const handleAttendance = async (type) => {
  const inputId   = type === 'check-in' ? 'attendance-image' : 'checkout-image';
  const msgBoxId  = type === 'check-in' ? 'message-box-checkin' : 'message-box-checkout';
  const btnId     = type === 'check-in' ? 'checkin-btn' : 'checkout-btn';
  const btnText   = type === 'check-in' ? '🟢 تسجيل حضور' : '🔴 تسجيل انصراف';

  const imageFile = document.getElementById(inputId)?.files[0];

  if (!imageFile) {
    showMessage('⚠️ يجب اختيار صورة أولاً!', 'error', msgBoxId);
    return;
  }

  setButtonState(btnId, true, '⏳ جاري الرفع...');
  toggleLoader(true);

  try {
    await recordAttendance({
      userId:       currentUser.uid,
      userName:     currentEmployeeData?.name || currentUser.email.split('@')[0],
      userRole:     currentEmployeeData?.role || 'representative',
      type,
      imageFile
    });

    const msg = type === 'check-in' ? '✅ تم تسجيل حضورك بنجاح!' : '✅ تم تسجيل انصرافك بنجاح!';
    showMessage(msg, 'success', msgBoxId);

    // إعادة تحميل الحالة لتطبيق القفل اليومي
    await loadEmployeeStatus(currentUser);

    // مسح الصورة
    const input = document.getElementById(inputId);
    if (input) input.value = '';

    const previewId = type === 'check-in' ? 'image-preview' : 'checkout-preview';
    const preview = document.getElementById(previewId);
    if (preview) preview.style.display = 'none';

  } catch (error) {
    showMessage('❌ ' + error.message, 'error', msgBoxId);
    setButtonState(btnId, false, '', btnText);
  } finally {
    toggleLoader(false);
  }
};

/**
 * تسجيل الخروج
 */
const handleLogout = async () => {
  try {
    await logoutUser();
  } catch {
    showMessage('حدث خطأ أثناء تسجيل الخروج.', 'error');
  }
};

// ---- تشغيل التطبيق ----
document.addEventListener('DOMContentLoaded', initEmployeePage);
