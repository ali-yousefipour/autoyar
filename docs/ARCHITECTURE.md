# معماری شاخهٔ main پس از tag v0.6.0

## Runtime افزونه

```text
Chrome Manifest V3
├── worker.mjs             دروازهٔ پیام، ضبط و اجرای پس‌زمینهٔ workflow v2
├── panel.html / panel.mjs سازگاری workflow تک‌دامنهٔ v1
├── studio.html / studio.mjs مسیر ضبط، بازبینی، بازپخش و گزارش workflow نسخهٔ ۲
├── studio.css              طراحی RTL واکنش‌گرا و کنترل‌های Canvas
├── content.js             recorder و runner محدود v1
├── recorder.js            ثبت رویداد برای v2
├── runner-v2.mjs          schema، interpreter، scope، journal و بودجهٔ عملیات
└── content-v2.js          انتظار DOM و adapter صفحه برای v2
```

Manifest مجوزهای `storage`, `scripting`, `tabs`, `sidePanel`, `downloads` را دارد؛ دسترسی originهای HTTP(S) اختیاری است و فقط پس از درخواست کاربر لازم می‌شود. هیچ host permission دائمی برای همهٔ سایت‌ها تعریف نشده است. Worker هر پیام recorder را به extension، tab، frame و origin ضبط‌شده محدود می‌کند.

## دو نسل workflow

- v1: `core.mjs`، `panel.mjs` و workflowهای `chrome.storage.local.workflows`. فقط یک origin و دستورهای محدود click/fill. پنل برای backward compatibility باقی است.
- v2: `runner-v2.mjs` و Studio، چند origin/tab، schema نسخه‌دار، branch، loop، انتظار شرطی، استخراج، fill، انتخاب یک گزینه و تغییر وضعیت checkbox و انتقال آزمایشی تصویر. click و upload postcondition صریح می‌خواهند؛ fill/select/check نتیجه را با شرط داده‌شده یا مقدار/وضعیت هدف کنترل می‌کنند.
- مقدارهای ورودی در زمان اجرا وارد می‌شوند. recorder مقدار متنی، گزینهٔ select یا وضعیت checkbox را ذخیره نمی‌کند؛ برای فیلدهای متنی/رایج فقط ارجاع به متغیر و برای select/check فقط نوع action و selector می‌سازد. ورودی‌های پشتیبانی‌شده در recorder و runner هم‌راستا هستند؛ فیلدهای password، username، کد یک‌بارمصرف و اطلاعات کارت کنار گذاشته می‌شوند. Studio تغییرات نشست ضبط را از `chrome.storage.session` دنبال می‌کند؛ با بسته/بازشدن صفحهٔ Studio، وضعیت و مرحله‌های ضبط جاری دوباره نمایش داده می‌شوند. تعریف workflow واردشده همچنان غیرقابل‌اعتماد است.

## Canvas و پیش‌نویس‌ها

- نوار بلوک‌ها فقط actionهای تعریف‌شده در schema v2 را می‌سازد. فیلدهای تب، selector، timeout، متغیر/مقدار، مرجع boolean و شرط نتیجه با DOM امن و بدون تفسیر کد ساخته می‌شوند.
- فهرست‌های ریشه و شاخه‌های if/foreach بلوک را به‌صورت تودرتو نمایش می‌دهند. بلوک در همان فهرست با drag/drop یا کنترل بالا/پایین جابه‌جا می‌شود؛ افزودن به فهرست تودرتو و حذف/تکثیر نیز در دسترس است.
- Undo/Redo تا ۱۰۰ snapshot را فقط در حافظهٔ همان نشست نگه می‌دارد. با بارگذاری workflow دیگر یا شروع خروجی recorder، تاریخچه پاک می‌شود و پس از reload حفظ نمی‌شود.
- کلیک‌های recorder بدون postcondition قابل اجرا نیستند. Studio تعداد و مرحله‌های نیازمند بازبینی را نشان می‌دهد، برای هر کلیک شرط نتیجه می‌خواهد و هنگام آماده‌سازی فیلد نخستین شرط ناقص را فوکوس می‌دهد؛ prepare و run همچنان از validateWorkflow عبور می‌کنند و workflow ناقص را رد می‌کنند. runner پیش از تعامل، عنصر را در صورت نیاز به viewport می‌آورد و یکتایی/فعال‌بودن آن را دوباره می‌سنجد. navigation، keyboard و select چندگزینه‌ای ضبط یا بازپخش نمی‌شوند.

## ذخیره‌سازی فعلی

- تعریف workflow و تاریخچه در `chrome.storage.local`.
- نشست ضبط در `chrome.storage.session`؛ بسته‌شدن مرورگر ممکن است نشست ضبط را پاک کند.
- تاریخچهٔ ویرایش Canvas فقط در حافظهٔ صفحه است و در storage ذخیره نمی‌شود.
- `studioJournal` و `history` metadata آخرین اجراها را نگه می‌دارند: شناسه، نام workflow، فاز، مسیر مرحله و تعداد عملیات؛ ورودی‌ها و متغیرها ذخیره نمی‌شوند. workflow v2 در Service Worker اجرا می‌شود و با بستن Studio ادامه می‌یابد.
- صف چندکاری/SQLite وجود ندارد. اگر Service Worker یا Chrome متوقف شود، journal ممکن است `running` یا `intent` بماند؛ resume خودکار و checkpoint بازیابی‌پذیر نداریم و شروع دوباره نیازمند بررسی دستی است.
- تصویر گرفته‌شده در v2 در حافظهٔ فرایند می‌ماند؛ runner پیش از upload یا `saveImage` هش SHA-256 را محاسبه و دوباره بررسی می‌کند. hash و تصویر وارد journal نمی‌شوند. `saveImage` دانلود اختیاری در Downloads ایجاد می‌کند؛ cleanup خودکار فایل ارائه نشده است.

## Windows companion و Native Messaging

`desktop/main.go` فایل‌های `desktop/extension/*` را embed می‌کند، در پوشهٔ تنظیمات کاربر مستقر می‌کند و پنجرهٔ فارسی Wails/WebView2 را بالا می‌آورد. `DesktopService` فقط وضعیت محلی را می‌خواند، Chrome/پوشهٔ افزونه را باز می‌کند و به کاربر اجازه می‌دهد ثبت HKCU میزبان را مدیریت کند. UI به JavaScript bridge محدود Wails متصل است. ضبط، designer و اجرای workflow در Desktop پیاده نشده‌اند.

در صورت انتخاب صریح کاربر، ابتدا intent ثبت یا حذف در `%APPDATA%\AutoYar\native-host-operation.json` ذخیره می‌شود؛ بعد فایل‌های میزبان و کلید HKCU Chrome تغییر می‌کنند. Windows Registry از API ویندوز خوانده می‌شود و مسیر manifest با مسیر AutoYar تطبیق داده می‌شود. اگر نتیجه مبهم باشد، وضعیت `uncertain` می‌ماند و عملیات تکرار خودکار ندارد؛ کلید دارای مسیر دیگری `conflict` محسوب می‌شود. `desktop/nativehost` framing و فرمان‌ها را مدیریت می‌کند و فقط workflow v2 را زیر `%APPDATA%\AutoYar\workflows` نگه می‌دارد. Studio با Native Messaging وضعیت و کتابخانهٔ دسکتاپ را می‌خواند و workflow را به‌صورت صریح وارد/صادر می‌کند. چون frontend خام است و bundler ندارد، build ویندوز bindingهای Wails را با `-b` تولید می‌کند تا runtime داخل bindingها بسته‌بندی شود؛ build نبودن import حل‌نشدهٔ `@wailsio/runtime` و وجود متد `GetOverview` را کنترل می‌کند. smoke test بسته کانال stdio میزبان GUI را با پیام ساختگی بررسی می‌کند. updater، scheduler و اجرای workflow از Desktop وجود ندارند.

## مرزهای معماری که هنوز وجود ندارند

Persistent Queue/SQLite، Protocol Host مستقل، abstraction scheduler، data adapters برای XLSX/CSV عمومی، migration خودکار v1→v2، designer گرافیکی و reconciliation با API مقصد هنوز پیاده‌سازی نشده‌اند. برای جزئیات به [وضعیت توسعه](DEVELOPMENT_STATUS.md) رجوع کنید.
