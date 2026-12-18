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
| Studio بصری | PARTIAL | Canvas افزونه actionهای workflow v2 از جمله select/check و ویرایش مرجع boolean را می‌سازد؛ افزودن و جابه‌جایی Drag & Drop، ویرایش شرط/حلقهٔ تودرتو، جابه‌جایی صفحه‌کلیدی، واگرد/ازنو تا ۱۰۰ تغییر و JSON پیشرفته دارد. صفحه به مسیر ضبط، بازبینی، بازپخش و گزارش مرتب شده است. آزمون Chromium محلی با DataTransfer مصنوعی موفق است. تاریخچه فقط در همان نشست حافظه‌ای است؛ designer بومی Windows، کشیدن واقعی با ماوس Chrome نصب‌شده و بازآرایی بین شاخه‌های تودرتو تأیید نشده‌اند. |
| Windows application | PARTIAL | ریشهٔ خرابی Setup نسخهٔ منتشرشدهٔ `v0.6.0`، import حل‌نشدهٔ `@wailsio/runtime` در frontend خام بدون bundler بود؛ بنابراین `GetOverview` اجرا نمی‌شد. در PR #20 binding با runtime داخلی (`wails3 generate bindings -b`) تولید می‌شود و build وجود `GetOverview` و نبود import حل‌نشده را کنترل می‌کند. CI ویندوز و artifact ساخت مجدد موفق‌اند؛ Setup بازسازی‌شده در WebView2 واقعی و پروفایل موقت باز شد و `GetOverview`، بارگذاری وضعیت، رفت‌وآمد خانه/راه‌اندازی/راهنما و تغییر پوسته پاسخ دادند. نسخهٔ منتشرشدهٔ `v0.6.0` تغییر نکرده است و این اصلاح هنوز merge/release نشده. Chrome واقعی و ثبت/حذف Registry آزمایش نشدند. ضبط و replay همچنان فقط در افزونه‌اند؛ designer بومی، updater و installer تعاملی وجود ندارد. |
| اجرای workflow پس از بستن Studio | PARTIAL | `worker.mjs` workflow v2 را بعد از preflight اجرا می‌کند؛ آزمون Chromium محلی بستن Studio در میانهٔ انتظار و پایان workflow را تأیید کرد. journal فقط metadata دارد؛ restart یا توقف Service Worker resume نمی‌شود و Chrome نصب‌شده آزمایش نشده است. |
| Native Messaging دوطرفه | PARTIAL | Go host با framing نسخهٔ ۱، request ID، handshake، timeout/reconnect، allowlist و کتابخانهٔ workflow v2 پیاده شده است؛ تغییر در PR #6 ادغام شد. اعتبارسنجی schema سمت Host برای select/check و literalهای نرمال‌شده در PR #9 با `go test`/`go vet` موفق شد. ثبت Registry intent را پیش از تغییر فایل و کلید ذخیره می‌کند؛ نتیجه با API ویندوز خوانده می‌شود و عملیات نامطمئن تکرار خودکار ندارد. ثبت واقعی Registry و اتصال Chrome نصب‌شده هنوز آزمون عملی نشده‌اند؛ کلید عمومی ثابت extension عرضه نشده است. |
| صف durable و resume | PARTIAL | فقط یک اجرای فعال در حافظهٔ Service Worker و journal/history محدود metadata در `chrome.storage.local`؛ ورودی‌ها ذخیره نمی‌شوند. صف SQLite، چند Job، checkpoint بازیابی‌پذیر و resume خودکار وجود ندارد. |
| scheduler | NOT_IMPLEMENTED | زمان‌بندی خودکار یا Windows Task Scheduler تنظیم نشده است. |
| فایل‌ها | PARTIAL | تصویر PNG/JPEG هم‌مبدأ با MIME/امضای فایل، سقف ۵ MiB و محاسبه و بازبینی SHA-256 پیش از upload/save در حافظهٔ اجرا؛ ورودی فایل محلی عمومی، XLSX، cleanup خودکار و گزارش خروجی وجود ندارد. |
| سناریوی خطیار | BLOCKED | دسترسی مجاز به سامانه‌ها، شناسه‌ها و selectorهای واقعی در دسترس نبود؛ فقط fixture ساختگی استفاده شده است. |
| نصب Chrome | PARTIAL | Load unpacked دستی؛ Chrome Web Store، CRX و سیاست سازمانی آماده نیستند. |
| بستهٔ سازمانی | PARTIAL | Windows workflow آرشیو ارزیابی شامل extension و راهنما می‌سازد؛ CRX امضاشده، ID ثابت و نصب اجباری ارائه نمی‌شود. |
| آزمون مرورگر | VERIFIED / BLOCKED | E2E افزونه روی Chromium همراه Playwright موفق؛ اجرای Service Worker در Chrome نصب‌شده در این محیط شروع نشد. |
| کامپایل Windows x64 | VERIFIED (Release CI) | Release run `50262845557` روی tag `v0.6.0` موفق شد؛ bindings، `go test`/`vet`، executable، pipe PING و استخراج آزمایشی Setup/Portable تأیید شدند. [Artifact موقت main CI](https://github.com/ali-yousefipour/autoyar/actions/runs/50261151852/artifacts/17211047025) unsigned بود؛ Go روی این ماشین نصب نیست. |
| امضای دیجیتال | BLOCKED | فایل‌های EXE نسخه‌های `0.5.0` و `0.6.0` unsigned هستند؛ گواهی و کلید معتبر Authenticode ارائه نشده است. |
| CI و Release | VERIFIED / PARTIAL | PR #17 و همهٔ چهار workflow روی `main` موفق شدند. [Release آزمایشی `v0.6.0`](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.6.0) از run `50262845557` منتشر و ۹ asset آن دانلود و checksumشان تطبیق داده شد؛ tag تاریخی `v0.5.0` دست‌نخورده است. قابلیت‌های عملیاتی این جدول همچنان ناقص‌اند. |
| مستندات و ممیزی secret | VERIFIED | وضعیت مستند و الگوهای کلید/token/کد ملی روی checkout بررسی شدند؛ matchی پیدا نشد. |

## مواردی که نباید عملیاتی معرفی شوند

- fixtureهای HTML فقط مقصدهای ساختگی‌اند و ذخیرهٔ واقعی سرور انجام نمی‌دهند.
- یک آزمون ۱۰۰۰ ردیفی شبیه‌سازی‌شده، آزمون بار در سامانه یا ۱۰۰۰ عملیات واقعی نیست.
- موفقیت در Chromium Playwright معادل Chrome نصب‌شده یا خطیار production نیست.
- GUI ویندوز از WebView2 سیستم استفاده می‌کند و ضبط/بازپخش را اجرا نمی‌کند. Setup منتشرشدهٔ `v0.6.0` درخواست وضعیت اولیه را در پل Wails معلق می‌گذاشت؛ اصلاح PR #20 در artifact ساخت مجدد و پنجرهٔ واقعی WebView2 تأیید شد، اما هنوز منتشر نشده است. آزمون مرورگر رابط با پل ساختگی است و جای آزمون Chrome نصب‌شده را نمی‌گیرد.
- ثبت Registry و اتصال Chrome نصب‌شده هنوز عملی تأیید نشده‌اند. Release `v0.5.0` تاریخی فقط پیش‌انتشار آزمایشی است و GUI جدید را شامل نمی‌شود.
- صف پایدار، زمان‌بندی، resume خودکار، امضای دیجیتال و اتصال مقصد واقعی وجود ندارند؛ پذیرش محصول کامل نیست.
