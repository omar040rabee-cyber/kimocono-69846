// ============================================================
// setup-employee.js
// سكريبت إضافة موظف جديد في Firebase - يُشغَّل مرة واحدة فقط
// كيف تستخدمه: افتح المتصفح على index.html وافتح Console
// ثم شغّل هذا الكود مباشرة (بعد تسجيل الدخول كأدمين)
// ============================================================

// ملاحظة: هذا الملف للاستخدام اليدوي من Firebase Console أو أداة إدارة.
// لإضافة موظف، أنشئ حساباً في Firebase Auth ثم أضف مستنداً في Firestore:

/*
  مجموعة: employees
  معرّف المستند: [uid الموظف من Firebase Auth]
  البيانات:
  {
    "name": "اسم الموظف",
    "email": "employee@company.com",
    "role": "driver",           // أو "representative"
    "phone": "01xxxxxxxxx",
    "createdAt": [timestamp]
  }

  أنواع الأدوار المدعومة:
  - driver        → سائق
  - representative → مندوب
*/

// مثال على بيانات موظف كامل:
const exampleEmployeeData = {
  name: "محمد أحمد",
  email: "mohammed@company.com",
  role: "driver",               // driver أو representative
  phone: "01012345678",
  isActive: true,
  createdAt: new Date().toISOString()
};

console.log("مثال على بيانات الموظف:", exampleEmployeeData);
console.log(`
=== خطوات إضافة موظف جديد ===

1. اذهب إلى: https://console.firebase.google.com
2. اختر مشروعك: kimocono-69846

--- إنشاء الحساب ---
3. Authentication > Users > Add user
4. أدخل: البريد + كلمة المرور
5. انسخ الـ UID المُنشَأ

--- إضافة البيانات ---
6. Firestore Database > employees (collection)
7. أضف Document بـ ID = نفس الـ UID
8. أضف الحقول:
   - name (string): اسم الموظف
   - email (string): بريده
   - role (string): driver أو representative
   - phone (string): رقم هاتفه
   - isActive (boolean): true

=== انتهى ===
`);
