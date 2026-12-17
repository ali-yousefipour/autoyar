# گزارش آزمون AutoYar

آخرین اجرای محلی افزونه: ۲۰۲۶-۱۲-۱۸ روی Windows، Node.js 22.23.1، Python 3.14.6 و Chromium همراه Playwright 1.56.1.

## موفق

- `node --test tests/*.test.mjs`: در پایهٔ v0.4.0 **۲۶ موفق، ۰ ناموفق** بود؛ اجرای این شاخه **۳۲ موفق، ۰ ناموفق** است.
  - ۶ آزمون هستهٔ v1.
  - ۱۷ آزمون موتور v2، شامل ۱۰۰۰ رکورد ساختگی، هویت، تصویر و عدم تکرار کلیک نامطمئن.
  - ۴ آزمون worker: سازگاری recorder v1 و v2، حذف مقدار ورودی، کنترل origin، رد پیام افزونهٔ دیگر و محدودیت درخواست Native Messaging.
  - ۵ آزمون Native client: handshake، همبستگی request ID، قطع ارتباط، عدم تکرار write، سقف payload و retry محدود.
- `node --check` برای فایل‌های JS/MJS افزونه و parse کردن `manifest.json`: موفق.
- `python tests/dom_test.py`: **۳ سناریو موفق**؛ انتظار DOM، تصویر/آپلود ساختگی، لغو و رد selector مبهم.
- `python tests/browser_test.py` روی Chromium همراه Playwright: موفق؛ افزونه load شد، دو origin محلی، جریان عکس ساختگی و ضبط بدون مقدار ورودی کار کردند.
- اسکن الگوهای متداول کلید GitHub/Google، private key و کد ملی عددی در checkout: **بدون match**.

## تغییرهای شاخهٔ `feature/native-messaging-bridge`

- `node --test tests/*.test.mjs`: **۳۲ موفق، ۰ ناموفق**.
- `python tests/dom_test.py`: **۳ سناریو موفق**.
- `python tests/browser_test.py` روی Chromium همراه Playwright: هر دو سناریوی افزونه موفق؛ ضبط و انتقال تصویر روی fixtureهای localhost.
- `node scripts/secret-scan.mjs`: **۸۷ فایل بررسی‌شده، بدون match**.
- Go روی ماشین محلی نصب نیست، اما `go test ./...` و `go vet ./...` روی runnerهای Linux و Windows در PR #6 موفق شدند.
- اتصال Native Messaging به Chrome نصب‌شده و تغییر Registry آزمایش نشده‌اند. نسخهٔ feature از این مسیر برای آزمون محلی استفاده نکرده است.

## Hosted CI شاخهٔ `feature/native-messaging-bridge`

چهار workflow روی commit `f6da8ac590ef9cd8d15e0c3b89f605f196d1d286` و PR #6 موفق شدند:

- [CI run #19](https://github.com/ali-yousefipour/autoyar/actions/runs/50168887574): `go test ./...`, `go vet ./...`, ۳۲ آزمون Node، syntax/JSON checks، secret scan و بستهٔ Chrome.
- [Windows Build run #18](https://github.com/ali-yousefipour/autoyar/actions/runs/50168887467): Go 1.27.5، Go tests/vet، build Windows x64، smoke extraction برای Setup/Portable و تطبیق SHA-256 شانزده فایل افزونهٔ embedded.
- [Browser E2E run #18](https://github.com/ali-yousefipour/autoyar/actions/runs/50168887496): DOM و extension/recorder E2E موفق.
- [Security run #18](https://github.com/ali-yousefipour/autoyar/actions/runs/50168887840): secret scan و CodeQL موفق.

Windows Build نه فایل را به Artifact با اندازهٔ فشردهٔ ۵٬۰۷۳٬۹۷۹ بایت و digest `c5a774474d0aa4e0378f8994031621f6a4535b61dfd24c19b52bf50e374990c5` بارگذاری کرد. [دانلود Artifact](https://github.com/ali-yousefipour/autoyar/actions/runs/50168887467/artifacts/17168524363). اجرای installer تعاملی، امضای Authenticode، ثبت Registry و اتصال Native Messaging به Chrome نصب‌شده در این CI پوشش داده نشده است.

## ناموفق یا انجام‌نشده

- همان E2E روی Chrome نصب‌شده ابتدا منتظر Service Worker ماند و timeout شد؛ علت نهایی مشخص نیست. این نتیجه به‌عنوان آزمون موفق Chrome ثبت نمی‌شود.
- اجرای E2E قدیمی ابتدا به‌دلیل `wait_for_function` با CSP صفحهٔ افزونه برخورد کرد؛ harness اصلاح شد تا از انتظار locator استفاده و در مسیر خطا browser را ببندد.
- Go روی ماشین محلی نصب نیست؛ build/EXE این شاخه در انتظار CI Windows است. شواهد Windows CI ذکرشده در بخش بعد مربوط به v0.4.0 است، نه این تغییر.
- نصب واقعی extension در Chrome، Registry، Native Messaging، Windows UI، recovery پس از restart، خطیار و ۱۰۰۰ رکورد واقعی اجرا نشدند.

## Hosted CI و ساخت Windows

PR [#1](https://github.com/ali-yousefipour/autoyar/pull/1) با head برابر `ea3c92f4a8aed46a6077d29915e9de921b57bba7` در commit `06cdc124be34b0dc193a3a1542d08f6114768761` ادغام شد. چهار workflow روی head PR موفق شدند: [CI](https://github.com/ali-yousefipour/autoyar/actions/runs/50155815339)، [Windows Build](https://github.com/ali-yousefipour/autoyar/actions/runs/50155815408)، [Browser E2E](https://github.com/ali-yousefipour/autoyar/actions/runs/50155815429) و [Security/CodeQL](https://github.com/ali-yousefipour/autoyar/actions/runs/50155815371).

Windows Build با Go 1.27.5 روی `windows/amd64` موفق شد: `go vet ./...`، ساخت Setup و Portable، استخراج هر دو بسته در مسیر موقت و تطبیق SHA-256 پانزده فایل extension. اسکریپت ۸ فایل خروجی را checksum کرد و artifact کامل ۳٬۱۱۰٬۶۸۸ بایت بود؛ digest آرشیو artifact برابر `sha256:7961e1850d30e9cf9953e0ae5ef27026ed180ffb3af8778222636768d7b010e1` است. این آزمون، امضای دیجیتال یا اجرای تعاملی GUI را تأیید نمی‌کند. EXE عمداً unsigned است.

Browser E2E روی Ubuntu 24.04 و Chromium همراه Playwright موفق بود. Chrome نصب‌شدهٔ کاربر همچنان به‌عنوان آزمون موفق گزارش نمی‌شود.

## تأیید نهایی پیش‌انتشار v0.4.0

- [Release workflow run #1](https://github.com/ali-yousefipour/autoyar/actions/runs/50158881649) روی tag `v0.4.0` موفق شد؛ tag به commit `7eb5148a8812810db6573a79f6f1b484e35e30b2` اشاره دارد و GitHub آن را prerelease ثبت کرده است.
- هر ۹ فایل Release در پوشهٔ محلی `dist/` دریافت شدند؛ اندازه و digest هرکدام با GitHub مطابقت داشت. هر ۸ فایل فهرست‌شده در `SHA256SUMS.txt` از نو هش و تأیید شدند.
- Setup و Portable EXEهای دانلودشده در Windows با `--extract` اجرا شدند. استخراج در مسیرهای موقت انجام شد و ۱۵ فایل extension با SHA-256 با checkout برابر بودند.
- `Get-AuthenticodeSignature` برای هر دو EXE مقدار `NotSigned` برگرداند. این smoke test رابط GUI، Native Messaging یا نصب واقعی در Chrome را تأیید نمی‌کند.
- گزارش قابل دانلود Release در زمان Windows packaging و پیش از اجرای مرحلهٔ انتشار تولید شد؛ بنابراین عبارت pending انتشار در آن snapshot همان لحظه را توصیف می‌کند. این فایل در `dist/` با digest `d8d8ed4c3d4c9c289676bf6c5f78d8e1ab03304de704530d4358fc54b1daf470` نگهداری شده است؛ این سند وضعیت نهایی پس از انتشار را ثبت می‌کند.

## تفسیر

آزمون Chromium با manifest موقت و فقط دو host محلی از پیش مجاز اجرا شد تا پنجرهٔ مجوز مرورگر لازم نباشد. سورس برنامه و runner همان checkout بود؛ manifest منتشرشده همچنان `optional_host_permissions` دارد. این آزمون، تعامل اختیاری permission با UI Chrome را نمی‌سنجد.

این گزارش آزمون synthetic را ثبت می‌کند و تأیید عملیاتی یا production محسوب نمی‌شود.
