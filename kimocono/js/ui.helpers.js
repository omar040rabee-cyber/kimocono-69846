// ============================================================
// ui.helpers.js
// المسؤول: دوال مساعدة لتحديث واجهة المستخدم (UI Layer)
// ============================================================

/**
 * عرض رسالة للمستخدم (نجاح أو خطأ)
 * @param {string} message - النص
 * @param {'success'|'error'|'info'} type - نوع الرسالة
 * @param {string} containerId - معرف عنصر HTML للعرض
 */
export const showMessage = (message, type, containerId = 'message-box') => {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.textContent = message;
  container.className = `message-box message-${type}`;
  container.style.display = 'block';

  // إخفاء الرسالة بعد 5 ثواني
  setTimeout(() => {
    container.style.display = 'none';
    container.textContent = '';
    container.className = 'message-box';
  }, 5000);
};

/**
 * تعطيل أو تفعيل زر مع تغيير النص
 * @param {string} buttonId - معرف الزر
 * @param {boolean} disabled - هل يتم تعطيله؟
 * @param {string} [loadingText] - النص أثناء التحميل
 * @param {string} [originalText] - النص الأصلي
 */
export const setButtonState = (buttonId, disabled, loadingText = '', originalText = '') => {
  const btn = document.getElementById(buttonId);
  if (!btn) return;

  btn.disabled = disabled;
  if (disabled && loadingText) btn.textContent = loadingText;
  if (!disabled && originalText) btn.textContent = originalText;
};

/**
 * إنشاء بطاقة HTML لسجل الحضور في لوحة الأدمين
 * @param {object} record - بيانات السجل
 * @returns {string} - HTML string
 */
export const createAttendanceCard = (record) => {
  const typeLabel = record.type === 'check-in' ? '🟢 حضور' : '🔴 انصراف';
  const roleLabel = record.userRole === 'driver' ? '🚗 سائق' : '📋 مندوب';
  const roleClass = record.userRole === 'driver' ? 'badge-driver' : 'badge-rep';

  return `
    <div class="record-card" data-role="${record.userRole}" data-type="${record.type}">
      <div class="record-image-wrapper">
        <img 
          src="${record.imageUrl}" 
          alt="صورة حضور ${record.userName}"
          class="record-image"
          loading="lazy"
          onclick="openImageModal('${record.imageUrl}', '${record.userName}')"
        />
        <span class="record-type-badge ${record.type === 'check-in' ? 'badge-in' : 'badge-out'}">
          ${typeLabel}
        </span>
      </div>
      <div class="record-info">
        <h3 class="record-name">${record.userName}</h3>
        <span class="role-badge ${roleClass}">${roleLabel}</span>
        <div class="record-meta">
          <span class="meta-item">🕐 ${record.displayTime}</span>
        </div>
      </div>
    </div>
  `;
};

/**
 * فتح نافذة عرض الصورة بالحجم الكامل
 * @param {string} imageUrl
 * @param {string} name
 */
export const openImageModal = (imageUrl, name) => {
  // إضافة دالة للـ window ليتمكن الـ HTML inline onclick من استدعائها
  const modal = document.getElementById('image-modal');
  const modalImg = document.getElementById('modal-image');
  const modalTitle = document.getElementById('modal-title');

  if (modal && modalImg) {
    modalImg.src = imageUrl;
    if (modalTitle) modalTitle.textContent = name;
    modal.classList.add('active');
  }
};

// جعل الدالة متاحة globally للـ onclick inline في HTML
window.openImageModal = openImageModal;

/**
 * إغلاق نافذة عرض الصورة
 */
export const closeImageModal = () => {
  const modal = document.getElementById('image-modal');
  if (modal) modal.classList.remove('active');
};

window.closeImageModal = closeImageModal;

/**
 * عرض/إخفاء Spinner التحميل
 * @param {boolean} show
 * @param {string} [containerId]
 */
export const toggleLoader = (show, containerId = 'loader') => {
  const loader = document.getElementById(containerId);
  if (loader) loader.style.display = show ? 'flex' : 'none';
};

/**
 * تحديث إحصائيات الأدمين في الـ UI
 * @param {object} stats
 */
export const updateStatsUI = (stats) => {
  const total = document.getElementById('stat-total');
  const drivers = document.getElementById('stat-drivers');
  const reps = document.getElementById('stat-reps');

  if (total) total.textContent = stats.totalToday;
  if (drivers) drivers.textContent = stats.driversToday;
  if (reps) reps.textContent = stats.representativesToday;
};

/**
 * تهيئة معاينة الصورة قبل الرفع
 * @param {string} inputId - معرف input الملف
 * @param {string} previewId - معرف عنصر img للمعاينة
 */
export const initImagePreview = (inputId, previewId) => {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);

  if (!input || !preview) return;

  input.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      preview.src = ev.target.result;
      preview.style.display = 'block';
    };
    reader.readAsDataURL(file);
  });
};
