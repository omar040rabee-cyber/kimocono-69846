// ============================================================
// auth.service.js
// المسؤول: كل منطق المصادقة (تسجيل الدخول والخروج)
// ============================================================

import { auth, db } from './firebase-config.js';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// البريد الإلكتروني الخاص بالأدمين الوحيد
const ADMIN_EMAIL = "hany@gmail.com";

/**
 * التحقق مما إذا كان المستخدم الحالي هو الأدمين
 * @param {object} user - كائن المستخدم من Firebase Auth
 * @returns {boolean}
 */
export const isAdmin = (user) => {
  if (!user) return false;
  return user.email === ADMIN_EMAIL;
};

/**
 * تسجيل الدخول باستخدام البريد وكلمة المرور
 * @param {string} email
 * @param {string} password
 * @returns {Promise<object>} - بيانات المستخدم مع نوعه (admin/employee)
 */
export const loginUser = async (email, password) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  if (isAdmin(user)) {
    return { user, role: 'admin' };
  }

  // جلب بيانات الموظف من Firestore
  const employeeDoc = await getDoc(doc(db, 'employees', user.uid));
  if (!employeeDoc.exists()) {
    await signOut(auth);
    throw new Error("لم يتم العثور على بيانات هذا الموظف. تواصل مع المدير.");
  }

  return { user, role: 'employee', employeeData: employeeDoc.data() };
};

/**
 * تسجيل الخروج
 */
export const logoutUser = async () => {
  await signOut(auth);
};

/**
 * مراقبة حالة تسجيل الدخول (Listener)
 * @param {function} callback - دالة تُستدعى عند تغيير حالة المستخدم
 */
export const onAuthChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};
