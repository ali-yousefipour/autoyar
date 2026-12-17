# گزارش آزمون AutoYar

آخرین اجرای کامل محلی: ۲۰۲۶-۱۲-۱۸ روی Windows، Node.js 22.23.1، Python 3.14.6 و Chromium همراه Playwright 1.56.1.

## موفق

- `node --test tests/*.test.mjs`: **۲۶ موفق، ۰ ناموفق**.
  - ۶ آزمون هستهٔ v1.
  - ۱۷ آزمون موتور v2، شامل ۱۰۰۰ رکورد ساختگی، هویت، تصویر و عدم تکرار کلیک نامطمئن.
  - ۳ آزمون worker: سازگاری recorder v1 و v2، حذف مقدار ورودی، کنترل origin و رد پیام افزونهٔ دیگر.
- `node --check` برای فایل‌های JS/MJS افزونه و parse کردن `manifest.json`: موفق.
- `python tests/dom_test.py`: **۳ سناریو موفق**؛ انتظار DOM، تصویر/آپلود ساختگی، لغو و رد selector مبهم.
- `python tests/browser_test.py` روی Chromium همراه Playwright: موفق؛ افزونه load شد، دو origin محلی، جریان عکس ساختگی و ضبط بدون مقدار ورودی کار کردند.
- اسکن الگوهای متداول کلید GitHub/Google، private key و کد ملی عددی در checkout: **بدون match**.

## ناموفق یا انجام‌نشده

- همان E2E روی Chrome نصب‌شده ابتدا منتظر Service Worker ماند و timeout شد؛ علت نهایی مشخص نیست. این نتیجه به‌عنوان آزمون موفق Chrome ثبت نمی‌شود.
- اجرای E2E قدیمی ابتدا به‌دلیل `wait_for_function` با CSP صفحهٔ افزونه برخورد کرد؛ harness اصلاح شد تا از انتظار locator استفاده و در مسیر خطا browser را ببندد.
- Go روی ماشین محلی نصب نبود و EXE محلی اجرا نشد. در عوض Windows CI ساخت x64 و smoke test بسته‌ها را با موفقیت انجام داد؛ شواهد Hosted CI پایین آمده‌اند.
- نصب واقعی extension در Chrome، Registry، Native Messaging، Windows UI، recovery پس از restart، خطیار و ۱۰۰۰ رکورد واقعی اجرا نشدند.

## Hosted CI و ساخت Windows

PR [#1](https://github.com/ali-yousefipour/autoyar/pull/1) با head برابر `ea3c92f4a8aed46a6077d29915e9de921b57bba7` در commit `06cdc124be34b0dc193a3a1542d08f6114768761` ادغام شد. چهار workflow روی head PR موفق شدند: [CI](https://github.com/ali-yousefipour/autoyar/actions/runs/50155815339)، [Windows Build](https://github.com/ali-yousefipour/autoyar/actions/runs/50155815408)، [Browser E2E](https://github.com/ali-yousefipour/autoyar/actions/runs/50155815429) و [Security/CodeQL](https://github.com/ali-yousefipour/autoyar/actions/runs/50155815371).

Windows Build با Go 1.27.5 روی `windows/amd64` موفق شد: `go vet ./...`، ساخت Setup و Portable، استخراج هر دو بسته در مسیر موقت و تطبیق SHA-256 پانزده فایل extension. اسکریپت ۸ فایل خروجی را checksum کرد و artifact کامل ۳٬۱۱۰٬۶۸۸ بایت بود؛ digest آرشیو artifact برابر `sha256:7961e1850d30e9cf9953e0ae5ef27026ed180ffb3af8778222636768d7b010e1` است. این آزمون، امضای دیجیتال یا اجرای تعاملی GUI را تأیید نمی‌کند. EXE عمداً unsigned است.

Browser E2E روی Ubuntu 24.04 و Chromium همراه Playwright موفق بود. Chrome نصب‌شدهٔ کاربر همچنان به‌عنوان آزمون موفق گزارش نمی‌شود. Release tag و دارایی‌های عمومی هنوز باید ساخته و دانلود شوند.

## تفسیر

آزمون Chromium با manifest موقت و فقط دو host محلی از پیش مجاز اجرا شد تا پنجرهٔ مجوز مرورگر لازم نباشد. سورس برنامه و runner همان checkout بود؛ manifest منتشرشده همچنان `optional_host_permissions` دارد. این آزمون، تعامل اختیاری permission با UI Chrome را نمی‌سنجد.

این گزارش آزمون synthetic را ثبت می‌کند و تأیید عملیاتی یا production محسوب نمی‌شود.
