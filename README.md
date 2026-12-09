# لوحة إدارة ونسة

موقع ثابت (HTML + JS) يعمل على GitHub Pages مجاناً. يستخدم Firebase Auth وRealtime Database ونفس قواعد التطبيق.

## الملفات
index.html, style.css, app.js

## خطوات النشر على GitHub Pages
1. انشر القواعد الجديدة (ملف wansa-rules-v1025.txt) في Firebase Console > Realtime Database > Rules > Publish.
2. أنشئ مستودعاً جديداً على GitHub بصلاحية Public (مطلوب للصفحات المجانية). الملفات لا تحوي أسراراً.
3. ارفع الملفات الثلاثة (index.html, style.css, app.js) إلى جذر المستودع.
4. من Settings > Pages اختر Branch: main و Folder: / (root) ثم Save.
5. افتح الرابط الذي يظهر (https://USERNAME.github.io/REPO/) وأدخل إعدادات المشروع مرة واحدة (الصق ملف google-services.json)، ثم سجّل الدخول بحساب المشرف.

## ملاحظات
- لا توجد أسرار داخل الملفات. إعدادات المشروع تُحفظ في متصفحك فقط.
- الدخول يتم بنفس اسم المستخدم وكلمة السر في التطبيق، والحساب يجب أن يكون في العقدة admins في قاعدة البيانات.
- جرّب العرض التجريبي ببيانات وهمية: أضف ?demo=1 إلى الرابط.
