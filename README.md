# اتوماسیون‌یار | AutoYar

**پیش‌انتشار آزمایشی نسخهٔ ۰٫۴٫۰** — افزونهٔ محلی Chrome با رابط فارسی برای ضبط محدود و اجرای گردش‌کارهای مرورگرِ مجاز. [دریافت فایل‌های انتشار](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.4.0)

## آنچه اکنون کار می‌کند

- افزونهٔ Manifest V3 با مجوزهای دامنه‌ای که فقط هنگام نیاز درخواست می‌شوند.
- ضبط چندتب کلیک و ورودی متنی، بدون ذخیرهٔ مقدار تایپ‌شده.
- موتور گردش‌کار نسخهٔ ۲ با `wait`، `assert`، `if`، `foreach`، استخراج DOM، کلیک، ورود مقدار و انتقال آزمایشی PNG/JPEG بین تب‌ها.
- انتظار برای وضعیت DOM به‌جای اتکا به زمان‌های ضبط‌شده؛ نتیجهٔ مبهم عملیات تغییردهنده باعث توقف می‌شود.
- پنل سازگاری برای گردش‌کارهای نسخهٔ ۱ که در `chrome.storage.local` مانده‌اند.
- در شاخهٔ توسعه، Native Messaging نسخه‌دار برای ثبت اختیاری host ویندوز و همگام‌سازی کتابخانهٔ workflow اضافه شده است؛ این تغییر هنوز در Release 0.4.0 منتشر نشده و به Windows/Chrome واقعی نیاز به تأیید دارد.
- آزمون واحد Node.js و آزمون E2E روی صفحات و داده‌های ساختگی.

نسخهٔ منتشرشدهٔ ۰٫۴٫۰ هنوز **محصول عملیاتی برای خطیار نیست**. رابط ویرایش گردش‌کار JSON‌محور است؛ رابط Drag & Drop، GUI بومی Windows، اجرای workflow از برنامه، صف durable و resume خودکار، زمان‌بندی، Excel، نصب سازمانی و امضای دیجیتال آماده نیستند. Native Messaging در شاخهٔ توسعه فقط وضعیت و انتقال کتابخانه را انجام می‌دهد؛ workflow را از Desktop اجرا نمی‌کند. انتخابگرهای خطیار و سامانهٔ جامع تاکسیرانی عمداً حدس زده نشده‌اند. از اطلاعات واقعی یا سامانهٔ عملیاتی استفاده نکنید.

## شروع در Chrome

1. پوشهٔ `extension` را در یک مسیر پایدار نگه دارید.
2. در `chrome://extensions`، Developer mode را روشن کنید و Load unpacked را برای `extension` بزنید.
3. استودیو را از آیکون افزونه باز کنید. مجوز دامنه را فقط برای صفحهٔ آزمایشی و با تأیید خودتان بدهید.
4. از فایل‌های `fixtures` و ورودی‌های ساختگی استفاده کنید.

روش Load unpacked نیازمند اقدام دستی کاربر است. ID پایدار Chrome، بستهٔ CRX و انتشار Chrome Web Store فراهم نشده‌اند.

## توسعه و آزمون

```powershell
node --test tests/*.test.mjs
node --check extension/worker.mjs
node --check extension/runner-v2.mjs
python tests/dom_test.py
python tests/browser_test.py
Set-Location desktop; go test ./...; go vet ./...
```

برای آزمون مرورگر، Playwright و Chromium لازم است. `CHROMIUM_PATH` اختیاری است؛ در صورت حذف، Chromium نصب‌شده برای Playwright استفاده می‌شود. اسکریپت E2E فقط صفحات localhost را باز می‌کند و برای آزمون به manifest موقت با مجوز همان دو origin نیاز دارد؛ manifest منتشرشده همچنان مجوزهای دامنه را اختیاری نگه می‌دارد.

## مستندات

- [وضعیت توسعه](docs/DEVELOPMENT_STATUS.md)
- [گزارش آزمون](docs/TEST_REPORT.md)
- [معماری](docs/ARCHITECTURE.md)
- [راهنمای کاربر](docs/USER_GUIDE.md)
- [اتصال Native Messaging](docs/NATIVE_MESSAGING.md)
- [نصب](docs/INSTALL.md)
- [ساخت Windows](docs/BUILD.md)
- [قرارداد گردش‌کار](docs/WORKFLOW_SCHEMA.md)
- [امنیت](docs/SECURITY.md)
- [همسان‌سازی مخازن](docs/REPOSITORY_SYNC.md)
- [مشکلات شناخته‌شده](docs/KNOWN_ISSUES.md)

## ساختار

`extension/` افزونه و موتور اجرا، `desktop/` راه‌انداز کنسولی Go و Native Host آزمایشی، `fixtures/` صفحات و تصاویر ساختگی، `tests/` آزمون‌ها و `.github/workflows/` کنترل‌های CI را نگه می‌دارند. Desktop launcher فعلی GUI نیست؛ Native Host فقط status و انتقال کتابخانه را پشتیبانی می‌کند.

## حریم خصوصی

دادهٔ واقعی راننده، کد ملی، تصویر پرسنلی، رمز، کوکی یا توکن را در GitHub، گردش‌کار نمونه، issue یا گزارش عمومی قرار ندهید. جزئیات در [SECURITY.md](docs/SECURITY.md) است.
