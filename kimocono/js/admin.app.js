// ============================================================
// admin.app.js
// المسؤول: منطق لوحة تحكم الأدمين
// ============================================================

import { loginUser, logoutUser, onAuthChange, isAdmin } from './auth.service.js';
import { getAllAttendanceRecords, getAttendanceStats } from './attendance.service.js';
import {
  showMessage,
  createAttendanceCard,
  updateStatsUI,
  toggleLoader,
  setButtonState
} from './ui.helpers.js';

// --- الحالة الحالية للفلاتر ---
let activeFilters = { role: '', date: '' };
let allRecords = [];

/**
 * تهيئة لوحة الأدمين
 */
const initAdminDashboard = () => {
  onAuthChange(async (user) => {
    if (user && isAdmin(user)) {
      // المستخدم هو الأدمين: عرض اللوحة
      showAdminDashboard();
      await loadDashboardData();
    } else if (user && !isAdmin(user)) {
      // موظف عادي دخل للأدمين: أعده للصفحة الرئيسية
      window.location.href = 'index.html';
    } else {
      // غير مسجل: عرض صفحة دخول الأدمين
      showAdminLogin();
    }
  });

  // مستمعي الأحداث
  document.getElementById('admin-login-form')?.addEventListener('submit', handleAdminLogin);
  document.getElementById('admin-logout-btn')?.addEventListener('click', handleAdminLogout);
  document.getElementById('filter-role')?.addEventListener('change', applyFilters);
  document.getElementById('filter-date')?.addEventListener('change', applyFilters);
  document.getElementById('clear-filters-btn')?.addEventListener('click', clearFilters);
  document.getElementById('refresh-btn')?.addEventListener('click', loadDashboardData);

  // إغلاق المودال بالنقر خارجه
  document.getElementById('image-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'image-modal') closeImageModal();
  });
};

/**
 * عرض لوحة التحكم وإخفاء صفحة الدخول
 */
const showAdminDashboard = () => {
  const loginSection = document.getElementById('admin-login-section');
  const dashboardSection = document.getElementById('admin-dashboard-section');
  if (loginSection) loginSection.style.display = 'none';
  if (dashboardSection) dashboardSection.style.display = 'block';
};

/**
 * عرض صفحة دخول الأدمين
 */
const showAdminLogin = () => {
  const loginSection = document.getElementById('admin-login-section');
  const dashboardSection = document.getElementById('admin-dashboard-section');
  if (loginSection) loginSection.style.display = 'flex';
  if (dashboardSection) dashboardSection.style.display = 'none';
};

/**
 * معالجة دخول الأدمين
 */
const handleAdminLogin = async (e) => {
  e.preventDefault();
  const email = document.getElementById('admin-email').value;
  const password = document.getElementById('admin-password').value;

  setButtonState('admin-login-btn', true, '⏳ جاري التحقق...');

  try {
    const result = await loginUser(email, password);

    if (result.role !== 'admin') {
      await logoutUser();
      showMessage('🚫 هذه الصفحة مخصصة للمدير فقط.', 'error', 'admin-message-box');
      setButtonState('admin-login-btn', false, '', '🔑 دخول المدير');
      return;
    }
    // onAuthChange سيتولى عرض اللوحة
  } catch (error) {
    const errorMessages = {
      'auth/invalid-credential': 'البريد أو كلمة المرور غير صحيحة.',
      'auth/too-many-requests': 'تم تجاوز عدد المحاولات. انتظر قليلاً.'
    };
    const msg = errorMessages[error.code] || error.message;
    showMessage(msg, 'error', 'admin-message-box');
    setButtonState('admin-login-btn', false, '', '🔑 دخول المدير');
  }
};

/**
 * تحميل بيانات لوحة التحكم الكاملة
 */
const loadDashboardData = async () => {
  toggleLoader(true, 'admin-loader');

  try {
    // جلب الإحصائيات والسجلات بالتوازي
    const [stats, records] = await Promise.all([
      getAttendanceStats(),
      getAllAttendanceRecords(activeFilters)
    ]);

    allRecords = records;
    updateStatsUI(stats);
    renderRecords(allRecords);

    // تحديث وقت آخر تحديث
    const lastUpdate = document.getElementById('last-update');
    if (lastUpdate) lastUpdate.textContent = new Date().toLocaleTimeString('ar-EG');

  } catch (error) {
    showMessage('❌ خطأ في جلب البيانات: ' + error.message, 'error', 'admin-message-box');
  } finally {
    toggleLoader(false, 'admin-loader');
  }
};

/**
 * عرض السجلات في الشبكة
 * @param {Array} records
 */
const renderRecords = (records) => {
  const grid = document.getElementById('records-grid');
  const emptyState = document.getElementById('empty-state');

  if (!grid) return;

  if (records.length === 0) {
    grid.innerHTML = '';
    if (emptyState) emptyState.style.display = 'flex';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';
  grid.innerHTML = records.map(createAttendanceCard).join('');

  // تحديث عداد النتائج
  const counter = document.getElementById('results-count');
  if (counter) counter.textContent = `${records.length} سجل`;
};

/**
 * تطبيق الفلاتر على البيانات
 */
const applyFilters = async () => {
  const roleFilter = document.getElementById('filter-role')?.value || '';
  const dateFilter = document.getElementById('filter-date')?.value || '';

  activeFilters = { role: roleFilter, date: dateFilter };

  toggleLoader(true, 'admin-loader');
  try {
    const records = await getAllAttendanceRecords(activeFilters);
    allRecords = records;
    renderRecords(allRecords);
  } catch (error) {
    showMessage('❌ خطأ في تطبيق الفلتر: ' + error.message, 'error', 'admin-message-box');
  } finally {
    toggleLoader(false, 'admin-loader');
  }
};

/**
 * مسح جميع الفلاتر
 */
const clearFilters = async () => {
  const roleFilter = document.getElementById('filter-role');
  const dateFilter = document.getElementById('filter-date');

  if (roleFilter) roleFilter.value = '';
  if (dateFilter) dateFilter.value = '';

  activeFilters = { role: '', date: '' };
  await loadDashboardData();
};

/**
 * معالجة خروج الأدمين
 */
const handleAdminLogout = async () => {
  try {
    await logoutUser();
  } catch (error) {
    showMessage('حدث خطأ أثناء تسجيل الخروج.', 'error', 'admin-message-box');
  }
};

// تشغيل لوحة الأدمين
document.addEventListener('DOMContentLoaded', initAdminDashboard);
