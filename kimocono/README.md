# 📋 نظام الحضور والانصراف - Kimocono

نظام متطور لتسجيل حضور وانصراف الموظفين مع الصور والتوقيت الدقيق.

---

## 🗂️ هيكلة الملفات

```
kimocono/
├── index.html              ← صفحة الموظف (دخول + تسجيل حضور)
├── admin.html              ← لوحة تحكم المدير
├── setup-employee.js       ← دليل إضافة الموظفين
├── firestore.rules         ← قواعد أمان Firestore (انسخها لـ Firebase)
├── storage.rules           ← قواعد أمان Storage (انسخها لـ Firebase)
│
├── css/
│   ├── style.css           ← نظام التصميم الأساسي (Design System)
│   ├── employee.css        ← تصميم صفحة الموظف
│   └── admin.css           ← تصميم لوحة الأدمين
│
└── js/
    ├── firebase-config.js  ← إعدادات Firebase
    ├── auth.service.js     ← منطق المصادقة
    ├── attendance.service.js ← منطق الحضور (Business Logic)
    ├── ui.helpers.js       ← دوال مساعدة لتحديث الـ UI
    ├── employee.app.js     ← تطبيق صفحة الموظف
    └── admin.app.js        ← تطبيق لوحة الأدمين
```

---

## ⚙️ خطوات الإعداد

### 1. إعداد Firebase Auth

اذهب إلى **Firebase Console > Authentication > Sign-in method**  
فعّل **Email/Password**

#### إنشاء حساب الأدمين:
- `Authentication > Users > Add user`
- Email: `hany@gmail.com`
- Password: `Mosalah@1797`

### 2. إعداد Firestore

```
Firebase Console > Firestore Database > Create database
```

افتح **Rules** وانسخ محتوى `firestore.rules` كاملاً.

### 3. إعداد Storage

```
Firebase Console > Storage > Get started
```

افتح **Rules** وانسخ محتوى `storage.rules` كاملاً.

### 4. إنشاء Indexes في Firestore

اذهب إلى **Firestore > Indexes > Composite** وأضف:
- Collection: `attendance` | Fields: `userId ASC, type ASC, timestamp ASC`
- Collection: `attendance` | Fields: `userRole ASC, timestamp DESC`
- Collection: `attendance` | Fields: `timestamp ASC` (single field)

### 5. إضافة موظف

راجع ملف `setup-employee.js` للتفاصيل الكاملة.

---

## 🔐 الأمان

| الميزة | الوصف |
|--------|-------|
| قاعدة 1 | الموظف يرى ويكتب بياناته فقط |
| قاعدة 2 | الأدمين يرى كل شيء (`hany@gmail.com`) |
| قاعدة 3 | التحقق من نوع الصورة وحجمها قبل الرفع |
| قاعدة 4 | ServerTimestamp لضمان دقة التوقيت |
| قاعدة 5 | القفل اليومي يمنع التسجيل المزدوج |

---

## 👤 بيانات الأدمين

| الحقل | القيمة |
|-------|--------|
| البريد | `hany@gmail.com` |
| كلمة المرور | `Mosalah@1797` |
| لوحة التحكم | `admin.html` |

---

## 🚀 التشغيل

افتح `index.html` مباشرة في المتصفح (يعمل بدون server لأنه يستخدم Firebase CDN).

> **ملاحظة:** لضمان عمل ES Modules، استخدم VS Code Live Server أو أي server محلي بسيط.

---

## 📊 البيانات المخزّنة في Firestore

### مجموعة `employees`
```json
{
  "name": "اسم الموظف",
  "email": "email@company.com",
  "role": "driver | representative",
  "phone": "01xxxxxxxxx",
  "isActive": true
}
```

### مجموعة `attendance`
```json
{
  "userId": "uid من Firebase Auth",
  "userName": "اسم الموظف",
  "userRole": "driver | representative",
  "type": "check-in | check-out",
  "imageUrl": "رابط الصورة في Storage",
  "timestamp": "ServerTimestamp",
  "date": "التاريخ بالعربي"
}
```
