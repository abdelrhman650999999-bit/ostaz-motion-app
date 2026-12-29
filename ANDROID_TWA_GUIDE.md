# دليل تحويل أستاذ موشن PRO إلى تطبيق أندرويد (TWA APK / AAB)

المشروع مجهّز بالكامل كـ **PWA** على `https://ostaz-motion-app.vercel.app`. لتحويله إلى تطبيق أندرويد مستقل بملء الشاشة:

## 1. أسرع طريقة (بدون كود — PWABuilder)
1. افتح `https://www.pwabuilder.com`
2. اكتب الرابط: `https://ostaz-motion-app.vercel.app`
3. اضغط **Package for stores** ← **Android** ← **Generate Package**
4. استخدم اسم الحزمة: `com.ostazmotion.pro`
5. حمّل ملف الـ ZIP اللي فيه `app-release-signed.apk` + `assetlinks.json`.

## 2. إزالة شريط المتصفح (Full Screen TWA)
1. انسخ بصمة **SHA-256** من ملف `signing-key-info.txt` (أو من لوحة Google Play).
2. افتح `public/.well-known/assetlinks.json` في الريبو وحط البصمة مكان `REPLACE_WITH_YOUR_RELEASE_KEY_SHA256_FINGERPRINT`.
3. اعمل Commit وارفع التحديث على Vercel.

## 3. التحقق النهائي
افتح `https://ostaz-motion-app.vercel.app/.well-known/assetlinks.json` وتأكد إنه بيرجع JSON سليم. بعد كده التطبيق يفتح على الموبايل بملء الشاشة زي أي تطبيق أصلي.
