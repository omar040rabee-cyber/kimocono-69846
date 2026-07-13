// ============================================================
// attendance.service.js
// المسؤول: كل منطق الحضور والانصراف (Business Logic)
// ============================================================

import { db, storage } from './firebase-config.js';
import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

// --- إعدادات الأمان لرفع الصور ---
const IMAGE_CONFIG = {
  maxSizeMB: 5,                                          // الحد الأقصى لحجم الصورة
  allowedTypes: ['image/jpeg', 'image/png', 'image/webp'] // أنواع الصور المسموح بها
};

/**
 * التحقق من صحة ملف الصورة قبل الرفع
 * @param {File} file - الملف المراد رفعه
 * @returns {{ valid: boolean, error?: string }}
 */
export const validateImageFile = (file) => {
  if (!file) return { valid: false, error: "لم يتم اختيار أي ملف." };

  if (!IMAGE_CONFIG.allowedTypes.includes(file.type)) {
    return { valid: false, error: `نوع الملف غير مسموح. أنواع مقبولة: JPG, PNG, WEBP` };
  }

  const fileSizeMB = file.size / (1024 * 1024);
  if (fileSizeMB > IMAGE_CONFIG.maxSizeMB) {
    return { valid: false, error: `حجم الملف كبير جداً. الحد الأقصى: ${IMAGE_CONFIG.maxSizeMB} ميجابايت` };
  }

  return { valid: true };
};

/**
 * رفع صورة إلى Firebase Storage مع التحقق المسبق
 * @param {File} file - ملف الصورة
 * @param {string} userId - معرف المستخدم لتنظيم المجلدات
 * @returns {Promise<string>} - رابط URL للصورة المرفوعة
 */
export const uploadAttendanceImage = async (file, userId) => {
  const validation = validateImageFile(file);
  if (!validation.valid) throw new Error(validation.error);

  // تسمية فريدة للملف: userId/timestamp.extension
  const ext = file.name.split('.').pop();
  const fileName = `${userId}/${Date.now()}.${ext}`;
  const storageRef = ref(storage, `attendance_images/${fileName}`);

  const snapshot = await uploadBytes(storageRef, file);
  const downloadURL = await getDownloadURL(snapshot.ref);
  return downloadURL;
};

/**
 * الحصول على بداية اليوم الحالي بتوقيت القاهرة كـ Timestamp
 * يُستخدم للمقارنة مع توقيت الخادم
 * @returns {Timestamp}
 */
const getTodayStartTimestamp = () => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  return Timestamp.fromDate(todayStart);
};

/**
 * التحقق مما إذا كان الموظف قد سجّل حضوره اليوم (منطق القفل اليومي)
 * @param {string} userId - معرف المستخدم
 * @param {string} type - نوع التسجيل: 'check-in' أو 'check-out'
 * @returns {Promise<boolean>}
 */
export const hasAttendanceToday = async (userId, type) => {
  const todayStart = getTodayStartTimestamp();

  const q = query(
    collection(db, 'attendance'),
    where('userId', '==', userId),
    where('type', '==', type),
    where('timestamp', '>=', todayStart)
  );

  const snapshot = await getDocs(q);
  return !snapshot.empty;
};

/**
 * تسجيل حضور أو انصراف موظف مع رفع صورة
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.userName
 * @param {string} params.userRole - 'driver' أو 'representative'
 * @param {string} params.type - 'check-in' أو 'check-out'
 * @param {File} params.imageFile - صورة التحقق
 * @returns {Promise<object>} - بيانات السجل المضاف
 */
export const recordAttendance = async ({ userId, userName, userRole, type, imageFile }) => {
  // 1. التحقق من وجود تسجيل مسبق اليوم (القفل اليومي)
  const alreadyRecorded = await hasAttendanceToday(userId, type);
  if (alreadyRecorded) {
    throw new Error(`لقد قمت بتسجيل ${type === 'check-in' ? 'الحضور' : 'الانصراف'} اليوم بالفعل.`);
  }

  // 2. رفع الصورة
  const imageUrl = await uploadAttendanceImage(imageFile, userId);

  // 3. كتابة السجل في Firestore مع serverTimestamp لضمان الدقة
  const attendanceData = {
    userId,
    userName,
    userRole,
    type,
    imageUrl,
    timestamp: serverTimestamp(), // توقيت الخادم لا توقيت الجهاز
    date: new Date().toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo' })
  };

  const docRef = await addDoc(collection(db, 'attendance'), attendanceData);
  return { id: docRef.id, ...attendanceData };
};

/**
 * جلب جميع سجلات الحضور (للأدمين مع إمكانية الفلترة)
 * @param {object} filters - فلاتر اختيارية
 * @param {string} [filters.role] - 'driver' أو 'representative'
 * @param {string} [filters.date] - تاريخ بصيغة YYYY-MM-DD
 * @returns {Promise<Array>}
 */
export const getAllAttendanceRecords = async (filters = {}) => {
  let q = query(collection(db, 'attendance'), orderBy('timestamp', 'desc'));

  const constraints = [orderBy('timestamp', 'desc')];

  if (filters.role) {
    constraints.push(where('userRole', '==', filters.role));
  }

  if (filters.date) {
    const selectedDate = new Date(filters.date);
    const dayStart = Timestamp.fromDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 0, 0, 0));
    const dayEnd = Timestamp.fromDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 23, 59, 59));
    constraints.push(where('timestamp', '>=', dayStart));
    constraints.push(where('timestamp', '<=', dayEnd));
  }

  q = query(collection(db, 'attendance'), ...constraints);
  const snapshot = await getDocs(q);

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    // تحويل Timestamp إلى وقت قابل للعرض
    displayTime: doc.data().timestamp?.toDate().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' }) || 'جاري التحميل...'
  }));
};

/**
 * جلب سجلات الحضور لموظف معين فقط
 * @param {string} userId
 * @returns {Promise<Array>}
 */
export const getMyAttendanceRecords = async (userId) => {
  const q = query(
    collection(db, 'attendance'),
    where('userId', '==', userId),
    orderBy('timestamp', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    displayTime: doc.data().timestamp?.toDate().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' }) || 'جاري التحميل...'
  }));
};

/**
 * جلب إحصائيات سريعة للأدمين
 * @returns {Promise<object>}
 */
export const getAttendanceStats = async () => {
  const todayStart = getTodayStartTimestamp();

  const todayQuery = query(
    collection(db, 'attendance'),
    where('timestamp', '>=', todayStart),
    where('type', '==', 'check-in')
  );

  const snapshot = await getDocs(todayQuery);
  const records = snapshot.docs.map(d => d.data());

  return {
    totalToday: records.length,
    driversToday: records.filter(r => r.userRole === 'driver').length,
    representativesToday: records.filter(r => r.userRole === 'representative').length
  };
};
