# اتوماسیون‌یار | AutoYar

**آخرین Release: v0.6.2 prerelease (unsigned)** — بهبود Studio ضبط/بازپخش، بازیابی وضعیت ضبط و ورودی‌های فرم؛ افزونهٔ محلی Chrome همراه برنامهٔ Windows برای راه‌اندازی و اتصال. [دریافت فایل‌های v0.6.2](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.6.2)

## آنچه اکنون کار می‌کند

- افزونهٔ Manifest V3 با مجوزهای دامنه‌ای که فقط هنگام نیاز درخواست می‌شوند.
- ضبط چندتب کلیک، ورودی‌های رایج متنی/email/date، انتخاب تک‌گزینه‌ای و checkbox؛ مقدار کنترل‌ها ذخیره نمی‌شود. نشست ضبط با بستن Studio حفظ و هنگام بازشدن دوباره نمایش داده می‌شود.
- موتور گردش‌کار نسخهٔ ۲ با `wait`، `assert`، `if`، `foreach`، استخراج DOM، کلیک، fill، انتخاب گزینه، تغییر checkbox و انتقال آزمایشی PNG/JPEG بین تب‌ها.
- اجرای v2 در Service Worker افزونه انجام می‌شود و با بسته‌شدن Studio ادامه می‌یابد؛ history/journal فقط metadata دارد و ورودی‌ها ذخیره نمی‌شوند. توقف یا راه‌اندازی دوبارهٔ Chrome هنوز resume خودکار ندارد.
- Canvas بصری افزونه برای افزودن و ویرایش بلوک‌ها، از جمله select/check و ورودی boolean، ترتیب با drag/drop یا دکمه‌های بالا/پایین، شرط و حلقهٔ تودرتو، Undo/Redo نشست جاری و JSON پیشرفته.
- انتظار برای وضعیت DOM به‌جای اتکا به زمان‌های ضبط‌شده؛ بازپخش عنصر را به viewport می‌آورد و نتیجهٔ مبهم عملیات تغییردهنده باعث توقف می‌شود.
- پنل سازگاری برای گردش‌کارهای نسخهٔ ۱ که در `chrome.storage.local` مانده‌اند.
- Native Messaging نسخه‌دار برای ثبت اختیاری host ویندوز و همگام‌سازی کتابخانهٔ workflow در main ادغام شده است. اتصال Chrome واقعی و ثبت Registry هنوز تأیید نشده‌اند.
- آزمون واحد Node.js و آزمون E2E روی صفحات و داده‌های ساختگی.

این پروژه هنوز **محصول عملیاتی برای خطیار نیست**. پنجرهٔ Windows راه‌اندازی، اتصال اختیاری کتابخانه و عیب‌یابی را راهنمایی می‌کند؛ ضبط، بازبینی و replay در Studio افزونه انجام می‌شود. Studio با fixtureهای ساختگی آزموده شده است. صف چندکاری durable و resume خودکار، زمان‌بندی، Excel، نصب سازمانی و امضای دیجیتال آماده نیستند. Native Host workflow را از Desktop اجرا نمی‌کند. اتصال Chrome نصب‌شده/Registry و انتخابگرهای سامانهٔ واقعی تأیید نشده‌اند. از اطلاعات واقعی یا سامانهٔ عملیاتی استفاده نکنید.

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

`extension/` افزونه و موتور اجرا، `desktop/` برنامهٔ Windows مبتنی بر WebView2 و Native Host، `fixtures/` صفحات و تصاویر ساختگی، `tests/` آزمون‌ها و `.github/workflows/` کنترل‌های CI را نگه می‌دارند. برنامهٔ Desktop راه‌اندازی/اتصال را پوشش می‌دهد؛ Native Host فقط status و انتقال کتابخانه را پشتیبانی می‌کند.

## حریم خصوصی

دادهٔ واقعی راننده، کد ملی، تصویر پرسنلی، رمز، کوکی یا توکن را در GitHub، گردش‌کار نمونه، issue یا گزارش عمومی قرار ندهید. جزئیات در [SECURITY.md](docs/SECURITY.md) است.
