# معماری نسخهٔ آزمایشی ۰٫۴٫۰

## Runtime افزونه

```text
Chrome Manifest V3
├── worker.mjs             دروازهٔ پیام و هماهنگ‌کنندهٔ ضبط v1/v2
├── panel.html / panel.mjs سازگاری workflow تک‌دامنهٔ v1
├── studio.html / studio.mjs استودیو JSON و workflow نسخهٔ ۲
├── content.js             recorder و runner محدود v1
├── recorder.js            ثبت رویداد برای v2
├── runner-v2.mjs          schema، interpreter، scope، journal و بودجهٔ عملیات
└── content-v2.js          انتظار DOM و adapter صفحه برای v2
```

Manifest مجوزهای `storage`, `scripting`, `tabs`, `sidePanel`, `downloads` را دارد؛ دسترسی originهای HTTP(S) اختیاری است و فقط پس از درخواست کاربر لازم می‌شود. هیچ host permission دائمی برای همهٔ سایت‌ها تعریف نشده است. Worker هر پیام recorder را به extension، tab، frame و origin ضبط‌شده محدود می‌کند.

## دو نسل workflow

- v1: `core.mjs`، `panel.mjs` و workflowهای `chrome.storage.local.workflows`. فقط یک origin و دستورهای محدود click/fill. پنل برای backward compatibility باقی است.
- v2: `runner-v2.mjs` و Studio، چند origin/tab، schema نسخه‌دار، branch، loop، انتظار شرطی، استخراج و انتقال آزمایشی تصویر. هر کلیک و upload باید postcondition داشته باشد؛ شرط از پیش برقرار، کلیک را متوقف می‌کند.
- مقدارهای ورودی در زمان اجرا وارد می‌شوند. recorder مقدار رویداد ورودی را ذخیره نمی‌کند. تعریف workflow واردشده همچنان غیرقابل‌اعتماد است.

## ذخیره‌سازی فعلی

- تعریف workflow و تاریخچه در `chrome.storage.local`.
- نشست ضبط در `chrome.storage.session`؛ بسته‌شدن مرورگر ممکن است نشست ضبط را پاک کند.
- `studioJournal` فقط آخرین اجرای محلی را در اختیار دارد و intent/confirmed/uncertain ثبت می‌کند. این مورد صف چندکاربره، SQLite، checkpoint قابل resume یا recovery خودکار نیست.
- تصویر گرفته‌شده در v2 در حافظهٔ فرایند نگه داشته می‌شود؛ `saveImage` دانلود اختیاری در Downloads ایجاد می‌کند. cleanup خودکار فایل ارائه نشده است.

## Windows companion فعلی

`desktop/main.go` فایل‌های `desktop/extension/*` را embed می‌کند، در پوشهٔ تنظیمات کاربر مستقر می‌کند و راهنمای متنی برای Load unpacked می‌دهد. این یک راه‌انداز کنسولی است؛ UI بومی، Native Messaging، Registry، updater، scheduler یا کنترل زندهٔ افزونه ندارد.

## مرزهای معماری که هنوز وجود ندارند

Persistent Queue/SQLite، Protocol Host مستقل، abstraction scheduler، data adapters برای XLSX/CSV عمومی، migration خودکار v1→v2، designer گرافیکی و reconciliation با API مقصد هنوز پیاده‌سازی نشده‌اند. برای جزئیات به [وضعیت توسعه](DEVELOPMENT_STATUS.md) رجوع کنید.
