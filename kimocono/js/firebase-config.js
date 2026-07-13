// ============================================================
// firebase-config.js
// المسؤول: إعداد وتهيئة Firebase وتصدير الخدمات المختلفة
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

// إعدادات Firebase الخاصة بالمشروع
const firebaseConfig = {
  apiKey: "AIzaSyA73TM38f4AiHfucqU5MXG6SPTcwj01QlQ",
  authDomain: "kimocono-69846.firebaseapp.com",
  projectId: "kimocono-69846",
  storageBucket: "kimocono-69846.firebasestorage.app",
  messagingSenderId: "596370075961",
  appId: "1:596370075961:web:c1587382d39436d3bfb8e8",
  measurementId: "G-NLR9KXKTGT"
};

// تهيئة التطبيق
const app = initializeApp(firebaseConfig);

// تصدير الخدمات للاستخدام في باقي الملفات
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
