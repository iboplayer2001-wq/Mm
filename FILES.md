# خريطة ملفات TM (اقرأها أولاً)

عند التطوير بالذكاء الاصطناعي لا ترفع المشروع كله: ارفع هذا الملف (FILES.md) + الملفات المطلوبة لمهمتك فقط من الجدول.

| المهمة | الملفات |
|---|---|
| القلم والكتابة والتأشير وسرعة الرسم | js/pdf-input.js، js/draw.js |
| تعديل نص ملف PDF المستورد (أداة ✏️) | js/pdf-input.js، js/viewer.js، js/text-editor.js |
| صندوق النص وشريط تنسيقه | js/text-editor.js، css/tools.css، index.html |
| فتح PDF والتكبير والتحديد وقراءة الكلمات | js/viewer.js، js/pdf-input.js |
| المكتبة والمجلدات والدفاتر وشاشة الترحيب | js/core.js، css/base.css، css/effects.css |
| الملصقات | js/stickers-catalog.js، js/stickers.js، css/stickers.css |
| القراءة الصوتية والترجمة والبحث | js/speak-translate.js |
| أزرار الشريط وأدوات الرسم والأشكال | js/ui-tools.js، css/tools.css، css/capsules.css، index.html |
| أدوات الدراسة (بطاقات، جرعات...) | js/study.js |
| لوحة القلم (الحجم واللون والعمق) | js/pen-panel.js، css/tools.css |
| زر التحديث (المصاصة) | js/updater.js، css/updater.css |
| الإشعارات | js/notifications.js |
| ارتفاع الأشرطة وبداية الصفحة | js/layout.js، css/capsules.css |
| الألوان والتصميم العام | css/base.css، css/effects.css |

## عند كل إصدار جديد (ثلاثة ملفات دائماً)
- index.html: رقم `APP_VER` في أول السكربتات
- sw.js: اسم الكاش `daftari-vXX`
- version.json: الرقم `v`

## قواعد لا تُكسر
- `const UPDATE_REPO='';` يبقى في index.html بهذا النص بالضبط، لأن make_android_assets.py يستبدله أثناء البناء.
- ترتيب وسوم `<script>` في index.html مهم (الملفات تتشارك متغيرات عامة)؛ لا تغيّره.
- ملف js/art.js صورة الفيونكا فقط (كبير الحجم)؛ لا ترفعه إلا لتغيير الصورة.
- ملفات جديدة تُضاف إلى قائمة sw.js ليعمل التطبيق بلا إنترنت.
- لا تغيير في build-apk.yml ولا المفتاح ولا appId.
