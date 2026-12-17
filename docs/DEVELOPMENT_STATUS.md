# وضعیت واقعی توسعه

آخرین بازبینی: ۲۰۲۶-۱۲-۱۸. این جدول وضعیت پیاده‌سازی فعلی را نشان می‌دهد، نه هدف نقشهٔ راه. «Verified» فقط به آزمون و محیطی اشاره دارد که در گزارش آمده است.

| قابلیت | وضعیت | شواهد / محدودیت |
|---|---|---|
| همسان‌سازی GitHub و آرشیو ۰٫۳٫۰ | VERIFIED | PR #1 ادغام شده؛ history پایه حفظ شد و `v0.4.0` از commit `7eb5148a8812810db6573a79f6f1b484e35e30b2` منتشر شد. |
| recorder و replay نسخهٔ ۱ | VERIFIED | آزمون worker؛ پنل قبلی و تعریف‌های `workflows` حفظ شده‌اند. اجرای E2E نسخهٔ ۱ در side panel واقعی انجام نشده است. |
| recorder چندتب نسخهٔ ۲ | VERIFIED | آزمون worker و آزمون Chromium با دو صفحهٔ localhost ساختگی. |
| اعتبارسنجی workflow v2، حلقه، شرط و سقف اجرا | VERIFIED | ۱۷ آزمون موتور؛ شامل ۱۰۰۰ ردیف ساختگی. |
| انتظار مبتنی بر DOM و توقف در نتیجهٔ مبهم | VERIFIED | آزمون‌های تأخیر، لغو، selector مبهم و جلوگیری از تکرار کلیک. |
| انتقال PNG/JPEG در صفحات ساختگی | VERIFIED | آزمون DOM و E2E در Chromium Playwright؛ سرور مقصد واقعی آزمایش نشده است. |
| ورود CSV | PARTIAL | CSV تک‌ستونهٔ ساده؛ Excel/XLSX، تطبیق ستون و اعتبارسنجی دسته‌ای وجود ندارد. |
| Studio بصری | PARTIAL | نمایش مراحل و ویرایش JSON؛ Drag & Drop، undo/redo و canvas واقعی وجود ندارد. |
| Windows application | PARTIAL | راه‌انداز Go کنسولی اکنون ثبت اختیاری Native Host برای کاربر جاری و کپی executable نسخه‌دار را دارد؛ رابط GUI، DPI، آیکون و workflow designer بومی وجود ندارد. |
| Native Messaging دوطرفه | PARTIAL | Go host با framing نسخهٔ ۱، شناسهٔ درخواست، handshake، timeout/reconnect سمت extension، allowlist و ذخیره‌سازی workflow v2 اضافه شده‌اند. منوی launcher ثبت/حذف HKCU و Studio فهرست/ورود/خروج کتابخانه را دارد. آزمون Go و اتصال Windows/Chrome نصب‌شده هنوز باید اجرا شود؛ کلید عمومی ثابت extension عرضه نشده است. |
| صف durable و resume | PARTIAL | یک journal محلی و وضعیت intent/confirmed/uncertain؛ صف SQLite، checkpoint بازیابی‌پذیر و resume خودکار وجود ندارد. |
| scheduler | NOT_IMPLEMENTED | زمان‌بندی خودکار یا Windows Task Scheduler تنظیم نشده است. |
| فایل‌ها | PARTIAL | تصویر same-origin با MIME/امضای فایل و سقف حجم؛ مسیر مجاز عمومی، SHA-256 فایل ورودی، cleanup خودکار و Excel وجود ندارد. |
| سناریوی خطیار | BLOCKED | دسترسی مجاز به سامانه‌ها، شناسه‌ها و selectorهای واقعی در دسترس نبود؛ فقط fixture ساختگی استفاده شده است. |
| نصب Chrome | PARTIAL | Load unpacked دستی؛ Chrome Web Store، CRX و سیاست سازمانی آماده نیستند. |
| بستهٔ سازمانی | PARTIAL | Windows workflow آرشیو ارزیابی شامل extension و راهنما می‌سازد؛ CRX امضاشده، ID ثابت و نصب اجباری ارائه نمی‌شود. |
| آزمون مرورگر | VERIFIED / BLOCKED | E2E افزونه روی Chromium همراه Playwright موفق؛ اجرای Service Worker در Chrome نصب‌شده در این محیط شروع نشد. |
| کامپایل Windows x64 | VERIFIED (CI) | Windows Build run #7 موفق: Go 1.27.5، `go vet`، ساخت x64، استخراج Setup و Portable و تطبیق SHA256 پانزده فایل extension. خروجی unsigned است. Go روی این ماشین نصب نیست. |
| امضای دیجیتال | BLOCKED | EXEهای ۰٫۴٫۰ در CI unsigned ساخته شدند؛ گواهی و کلید معتبر Authenticode ارائه نشده است. |
| CI و Release | VERIFIED | چهار workflow و Release workflow موفق‌اند؛ `v0.4.0` به‌صورت prerelease با ۹ asset منتشر و هر ۸ checksum تأیید شد. جزئیات در گزارش آزمون است. |
| مستندات و ممیزی secret | VERIFIED | وضعیت مستند و الگوهای کلید/token/کد ملی روی checkout بررسی شدند؛ matchی پیدا نشد. |

## مواردی که نباید عملیاتی معرفی شوند

- fixtureهای HTML فقط مقصدهای ساختگی‌اند و ذخیرهٔ واقعی سرور انجام نمی‌دهند.
- یک آزمون ۱۰۰۰ ردیفی شبیه‌سازی‌شده، آزمون بار در سامانه یا ۱۰۰۰ عملیات واقعی نیست.
- موفقیت در Chromium Playwright معادل Chrome نصب‌شده یا خطیار production نیست.
- راه‌انداز Go قدیمی، نصب‌کنندهٔ GUI، Native Host یا ارتباط زندهٔ Desktop-Chrome نیست.
- Stage 19–21: PRها، Actions، tag، prerelease و دانلود/checksum دارایی‌ها تأیید شده‌اند. این مراحل انتشار کامل‌اند؛ پذیرش محصول به علت قابلیت‌های ناقص بالا کامل نیست.
