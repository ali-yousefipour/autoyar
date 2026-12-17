# وضعیت واقعی توسعه

آخرین بازبینی: ۲۰۲۶-۱۲-۱۸. این جدول وضعیت پیاده‌سازی فعلی را نشان می‌دهد، نه هدف نقشهٔ راه. «Verified» فقط به آزمون و محیطی اشاره دارد که در گزارش آمده است.

| قابلیت | وضعیت | شواهد / محدودیت |
|---|---|---|
| همسان‌سازی GitHub و آرشیو ۰٫۳٫۰ | VERIFIED | PR #1 ادغام شده؛ history پایه حفظ شد و `v0.4.0` از commit `7eb5148a8812810db6573a79f6f1b484e35e30b2` منتشر شد. |
| recorder و replay نسخهٔ ۱ | VERIFIED | آزمون worker؛ پنل قبلی و تعریف‌های `workflows` حفظ شده‌اند. اجرای E2E نسخهٔ ۱ در side panel واقعی انجام نشده است. |
| recorder چندتب نسخهٔ ۲ | VERIFIED | آزمون worker و Chromium روی صفحه‌های ساختگی؛ click، fill، select تک‌گزینه‌ای و checkbox را ضبط می‌کند. مقدار/وضعیت واقعی کنترل‌ها ذخیره نمی‌شود و بازپخش متغیرها در E2E انجام شد. keyboard، navigation و چندگزینه‌ای هنوز ضبط نمی‌شوند. |
| اعتبارسنجی workflow v2، حلقه، شرط و سقف اجرا | VERIFIED | آزمون‌های موتور شامل مقدارهای boolean، actionهای select/check، عدم اجرای mutation با ورودی boolean نامعتبر و سقف ۱۰۰۰ ردیف ساختگی. |
| انتظار مبتنی بر DOM و توقف در نتیجهٔ مبهم | VERIFIED | آزمون‌های تأخیر، لغو، selector مبهم و جلوگیری از تکرار کلیک. |
| انتقال PNG/JPEG در صفحات ساختگی | VERIFIED | آزمون DOM و E2E در Chromium Playwright؛ سرور مقصد واقعی آزمایش نشده است. |
| ورود CSV | PARTIAL | CSV تک‌ستونهٔ ساده؛ Excel/XLSX، تطبیق ستون و اعتبارسنجی دسته‌ای وجود ندارد. |
| Studio بصری | PARTIAL | Canvas افزونه actionهای workflow v2 از جمله select/check و ویرایش مرجع boolean را می‌سازد؛ افزودن و جابه‌جایی Drag & Drop، ویرایش شرط/حلقهٔ تودرتو، جابه‌جایی صفحه‌کلیدی، واگرد/ازنو تا ۱۰۰ تغییر و JSON پیشرفته دارد. آزمون Chromium محلی با DataTransfer مصنوعی موفق است. تاریخچه فقط در همان نشست حافظه‌ای است؛ designer بومی Windows، کشیدن واقعی با ماوس Chrome نصب‌شده و بازآرایی بین شاخه‌های تودرتو تأیید نشده‌اند. |
| Windows application | PARTIAL | راه‌انداز Go کنسولی اکنون ثبت اختیاری Native Host برای کاربر جاری و کپی executable نسخه‌دار را دارد؛ رابط GUI، DPI، آیکون و workflow designer بومی وجود ندارد. |
| Native Messaging دوطرفه | PARTIAL | Go host با framing نسخهٔ ۱، request ID، handshake، timeout/reconnect، allowlist و کتابخانهٔ workflow v2 پیاده شده است؛ تغییر در PR #6 ادغام شد. اعتبارسنجی schema سمت Host برای select/check و literalهای نرمال‌شده در PR #9 با `go test`/`go vet` موفق شد. ثبت Registry و اتصال Chrome نصب‌شده هنوز آزمون عملی نشده‌اند؛ کلید عمومی ثابت extension عرضه نشده است. |
| صف durable و resume | PARTIAL | یک journal محلی و وضعیت intent/confirmed/uncertain؛ صف SQLite، checkpoint بازیابی‌پذیر و resume خودکار وجود ندارد. |
| scheduler | NOT_IMPLEMENTED | زمان‌بندی خودکار یا Windows Task Scheduler تنظیم نشده است. |
| فایل‌ها | PARTIAL | تصویر same-origin با MIME/امضای فایل و سقف حجم؛ مسیر مجاز عمومی، SHA-256 فایل ورودی، cleanup خودکار و Excel وجود ندارد. |
| سناریوی خطیار | BLOCKED | دسترسی مجاز به سامانه‌ها، شناسه‌ها و selectorهای واقعی در دسترس نبود؛ فقط fixture ساختگی استفاده شده است. |
| نصب Chrome | PARTIAL | Load unpacked دستی؛ Chrome Web Store، CRX و سیاست سازمانی آماده نیستند. |
| بستهٔ سازمانی | PARTIAL | Windows workflow آرشیو ارزیابی شامل extension و راهنما می‌سازد؛ CRX امضاشده، ID ثابت و نصب اجباری ارائه نمی‌شود. |
| آزمون مرورگر | VERIFIED / BLOCKED | E2E افزونه روی Chromium همراه Playwright موفق؛ اجرای Service Worker در Chrome نصب‌شده در این محیط شروع نشد. |
| کامپایل Windows x64 | VERIFIED (CI) | Windows Build PR #9 و main: Go tests/vet، ساخت x64، استخراج و hash smoke برای Setup/Portable و کنترل SHA256 شانزده فایل extension موفق شد. Artifact main run `50182863396` برابر ۵٬۱۲۴٬۹۹۳ بایت و digest آن `85754e1d2455e580735d5bf36f87a1bb83216cac4f8e9e3b1430081ec6dff1c2` است و ۱۴ روز در Actions می‌ماند. خروجی unsigned است؛ Go روی این ماشین نصب نیست. |
| امضای دیجیتال | BLOCKED | EXEهای ۰٫۴٫۰ در CI unsigned ساخته شدند؛ گواهی و کلید معتبر Authenticode ارائه نشده است. |
| CI و Release | VERIFIED / PARTIAL | چهار workflow PR #6 تا #9 موفق‌اند. ضبط select/checkbox در PR #9 با squash در `f9951d01e62a26db59e60a2dca25338809556bb8` به main ادغام شد؛ هر چهار workflow روی merge commit نیز موفق‌اند. tag/release v0.4.0 بازنویسی نشده و تغییرهای بعدی را ندارد. |
| مستندات و ممیزی secret | VERIFIED | وضعیت مستند و الگوهای کلید/token/کد ملی روی checkout بررسی شدند؛ matchی پیدا نشد. |

## مواردی که نباید عملیاتی معرفی شوند

- fixtureهای HTML فقط مقصدهای ساختگی‌اند و ذخیرهٔ واقعی سرور انجام نمی‌دهند.
- یک آزمون ۱۰۰۰ ردیفی شبیه‌سازی‌شده، آزمون بار در سامانه یا ۱۰۰۰ عملیات واقعی نیست.
- موفقیت در Chromium Playwright معادل Chrome نصب‌شده یا خطیار production نیست.
- راه‌انداز Go کنسولی است؛ Native Host و مسیر ارتباط افزونه پیاده شده‌اند اما اتصال Chrome نصب‌شده/Registry عملی تأیید نشده است. GUI بومی وجود ندارد.
- Tag و Release v0.4.0 پیش از ادغام Native Host ساخته شده‌اند و این تغییر و Canvas را شامل نمی‌شوند. پذیرش محصول به‌علت قابلیت‌های ناقص بالا کامل نیست.
