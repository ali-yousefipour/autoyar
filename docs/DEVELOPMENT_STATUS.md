# وضعیت واقعی توسعه

آخرین بازبینی: ۲۰۲۶-۱۲-۱۸. این جدول وضعیت پیاده‌سازی فعلی را نشان می‌دهد، نه هدف نقشهٔ راه. «Verified» فقط به آزمون و محیطی اشاره دارد که در گزارش آمده است.

| قابلیت | وضعیت | شواهد / محدودیت |
|---|---|---|
| همسان‌سازی GitHub و آرشیو ۰٫۳٫۰ | VERIFIED | PR #1 ادغام شده؛ history پایه حفظ شد و `v0.4.0` از commit `7eb5148a8812810db6573a79f6f1b484e35e30b2` منتشر شد. |
| recorder و replay نسخهٔ ۱ | VERIFIED | آزمون worker؛ پنل قبلی و تعریف‌های `workflows` حفظ شده‌اند. اجرای E2E نسخهٔ ۱ در side panel واقعی انجام نشده است. |
| recorder چندتب نسخهٔ ۲ | PARTIAL | click، fill فیلدهای متنی و رایج (از جمله email/date)، select تک‌گزینه‌ای و checkbox را روی صفحه‌های ساختگی ضبط/بازپخش می‌کند؛ فقط نوع و selector ثبت می‌شود و مقدار کنترل وارد workflow یا log نمی‌شود. نشست ضبط در `chrome.storage.session` پس از بسته‌شدن Studio بازیابی و مرحله‌ها زنده نمایش داده می‌شوند. بازپخش عنصر را به viewport می‌آورد. کلیک ضبط‌شده تا تعیین شرط نتیجه در Canvas پیش‌نویس است؛ navigation، keyboard و select چندگزینه‌ای وجود ندارد. Chrome نصب‌شده آزمایش نشده است. |
| اعتبارسنجی workflow v2، حلقه، شرط و سقف اجرا | VERIFIED | آزمون‌های موتور شامل مقدارهای boolean، actionهای select/check، عدم اجرای mutation با ورودی boolean نامعتبر و سقف ۱۰۰۰ ردیف ساختگی. |
| انتظار مبتنی بر DOM و توقف در نتیجهٔ مبهم | VERIFIED | آزمون‌های تأخیر، لغو، selector مبهم و جلوگیری از تکرار کلیک. |
| انتقال PNG/JPEG در صفحات ساختگی | VERIFIED | آزمون DOM و E2E در Chromium Playwright؛ سرور مقصد واقعی آزمایش نشده است. |
| ورود CSV | PARTIAL | CSV تک‌ستونهٔ ساده؛ Excel/XLSX، تطبیق ستون و اعتبارسنجی دسته‌ای وجود ندارد. |
| Studio بصری | PARTIAL | Canvas افزونه actionهای workflow v2 از جمله select/check و ویرایش مرجع boolean را می‌سازد؛ افزودن و جابه‌جایی Drag & Drop، ویرایش شرط/حلقهٔ تودرتو، جابه‌جایی صفحه‌کلیدی، واگرد/ازنو تا ۱۰۰ تغییر و JSON پیشرفته دارد. ضبط زنده با بازیابی نشست پس از بازشدن دوبارهٔ Studio، شمارنده و فهرست آخرین مرحله‌ها؛ Canvas تعداد کلیک‌های بدون شرط نتیجه را روشن می‌کند و پیش از اعتبارسنجی، فیلد شرط را فوکوس می‌دهد. آزمون Chromium محلی با DataTransfer مصنوعی موفق است. تاریخچه فقط در همان نشست حافظه‌ای است؛ designer بومی Windows، کشیدن واقعی با ماوس Chrome نصب‌شده و بازآرایی بین شاخه‌های تودرتو تأیید نشده‌اند. |
| Windows application | PARTIAL | ریشهٔ خرابی Setup نسخهٔ `v0.6.0`، import حل‌نشدهٔ `@wailsio/runtime` در frontend خام بدون bundler بود؛ بنابراین `GetOverview` اجرا نمی‌شد. اصلاح PR #20 در `v0.6.1` منتشر شد: binding داخلی تولید و نبودن binding وضعیت یا import حل‌نشده در build کنترل می‌شود. Setup نسخهٔ `v0.6.1` پیش‌تر در WebView2 واقعی و پروفایل موقت بررسی شد؛ Setup نسخهٔ `v0.6.2` نیز روی همین سیستم با APPDATA/LOCALAPPDATA موقت باز شد و خانه، راهنمای نصب، عیب‌یابی، تازه‌سازی وضعیت و پوستهٔ روشن/تیره کار کردند. برنامه یک تعارض موجود Native Messaging را فقط خواند و ثبت اتصال را غیرفعال کرد؛ Registry تغییر نکرد و Chrome واقعی استفاده نشد. ضبط و replay همچنان فقط در افزونه‌اند؛ designer بومی، updater و installer تعاملی وجود ندارد. |
| اجرای workflow پس از بستن Studio | PARTIAL | `worker.mjs` workflow v2 را بعد از preflight اجرا می‌کند؛ آزمون Chromium محلی بستن Studio در میانهٔ انتظار و پایان workflow را تأیید کرد. journal فقط metadata دارد؛ restart یا توقف Service Worker resume نمی‌شود و Chrome نصب‌شده آزمایش نشده است. |
| Native Messaging دوطرفه | PARTIAL | Go host با framing نسخهٔ ۱، request ID، handshake، timeout/reconnect، allowlist و کتابخانهٔ workflow v2 پیاده شده است؛ تغییر در PR #6 ادغام شد. اعتبارسنجی schema سمت Host برای select/check و literalهای نرمال‌شده در PR #9 با `go test`/`go vet` موفق شد. ثبت Registry intent را پیش از تغییر فایل و کلید ذخیره می‌کند؛ نتیجه با API ویندوز خوانده می‌شود و عملیات نامطمئن تکرار خودکار ندارد. ثبت واقعی Registry و اتصال Chrome نصب‌شده هنوز آزمون عملی نشده‌اند؛ کلید عمومی ثابت extension عرضه نشده است. |
| صف durable و resume | PARTIAL | فقط یک اجرای فعال در حافظهٔ Service Worker و journal/history محدود metadata در `chrome.storage.local`؛ ورودی‌ها ذخیره نمی‌شوند. صف SQLite، چند Job، checkpoint بازیابی‌پذیر و resume خودکار وجود ندارد. |
| scheduler | NOT_IMPLEMENTED | زمان‌بندی خودکار یا Windows Task Scheduler تنظیم نشده است. |
| فایل‌ها | PARTIAL | تصویر PNG/JPEG هم‌مبدأ با MIME/امضای فایل، سقف ۵ MiB و محاسبه و بازبینی SHA-256 پیش از upload/save در حافظهٔ اجرا؛ ورودی فایل محلی عمومی، XLSX، cleanup خودکار و گزارش خروجی وجود ندارد. |
| سناریوی خطیار | BLOCKED | دسترسی مجاز به سامانه‌ها، شناسه‌ها و selectorهای واقعی در دسترس نبود؛ فقط fixture ساختگی استفاده شده است. |
| نصب Chrome | PARTIAL | Load unpacked دستی؛ Chrome Web Store، CRX و سیاست سازمانی آماده نیستند. |
| بستهٔ سازمانی | PARTIAL | Windows workflow آرشیو ارزیابی شامل extension و راهنما می‌سازد؛ CRX امضاشده، ID ثابت و نصب اجباری ارائه نمی‌شود. |
| آزمون مرورگر | VERIFIED / BLOCKED | E2E افزونه روی Chromium همراه Playwright موفق؛ اجرای Service Worker در Chrome نصب‌شده در این محیط شروع نشد. |
| کامپایل Windows x64 | VERIFIED (Release CI) | Release run `50319715646` روی tag `v0.6.2` موفق شد؛ `go test`/`vet`، executable، pipe PING، استخراج Setup/Portable و بسته‌بندی تأیید شدند. ۹ asset و digestهای آن‌ها با GitHub metadata و `SHA256SUMS.txt` تطبیق داده شدند؛ Windows EXEها unsigned هستند. |
| امضای دیجیتال | BLOCKED | فایل‌های EXE نسخه‌های `0.5.0`، `0.6.0`، `0.6.1` و `0.6.2` unsigned هستند؛ گواهی و کلید معتبر Authenticode ارائه نشده است. |
| CI و Release | VERIFIED / PARTIAL | PR #24 ادغام شد و هر پنج workflow روی commit `2da6096e01829b253f2268350335ab344c3d7245` موفق شدند. [Release آزمایشی `v0.6.2`](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.6.2) از run `50319715646` منتشر شد؛ هر ۹ asset و هر ۸ checksum داخلی تطبیق داده شدند. tag تاریخی `v0.6.0` دست‌نخورده است. قابلیت‌های عملیاتی این جدول همچنان ناقص‌اند. |
| مستندات و ممیزی secret | VERIFIED | وضعیت مستند و الگوهای کلید/token/کد ملی روی checkout بررسی شدند؛ matchی پیدا نشد. |

## مواردی که نباید عملیاتی معرفی شوند

- fixtureهای HTML فقط مقصدهای ساختگی‌اند و ذخیرهٔ واقعی سرور انجام نمی‌دهند.
- یک آزمون ۱۰۰۰ ردیفی شبیه‌سازی‌شده، آزمون بار در سامانه یا ۱۰۰۰ عملیات واقعی نیست.
- موفقیت در Chromium Playwright معادل Chrome نصب‌شده یا خطیار production نیست.
- GUI ویندوز از WebView2 سیستم استفاده می‌کند و ضبط/بازپخش را اجرا نمی‌کند. مشکل وضعیت اولیهٔ Setup در `v0.6.0` در Release `v0.6.1` اصلاح شد و روی artifact بازسازی‌شده در WebView2 واقعی بررسی شد. آزمون مرورگر رابط با پل ساختگی است و جای آزمون Chrome نصب‌شده را نمی‌گیرد.
- ثبت Registry و اتصال Chrome نصب‌شده هنوز عملی تأیید نشده‌اند. Release `v0.5.0` تاریخی فقط پیش‌انتشار آزمایشی است و GUI جدید را شامل نمی‌شود.
- صف پایدار، زمان‌بندی، resume خودکار، امضای دیجیتال و اتصال مقصد واقعی وجود ندارند؛ پذیرش محصول کامل نیست.
