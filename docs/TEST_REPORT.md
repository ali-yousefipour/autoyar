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
- Go نصب نبود. دریافت مستقیم آرشیو رسمی از URL CDN پاسخ 404 داد، بنابراین کامپایل محلی یا اجرای EXE انجام نشد. Windows CI در صورت اضافه‌شدن workflow می‌تواند این شکاف را جداگانه پوشش دهد.
- نصب واقعی extension در Chrome، Registry، Native Messaging، Windows UI، recovery پس از restart، خطیار و ۱۰۰۰ رکورد واقعی اجرا نشدند.

## تفسیر

آزمون Chromium با manifest موقت و فقط دو host محلی از پیش مجاز اجرا شد تا پنجرهٔ مجوز مرورگر لازم نباشد. سورس برنامه و runner همان checkout بود؛ manifest منتشرشده همچنان `optional_host_permissions` دارد. این آزمون، تعامل اختیاری permission با UI Chrome را نمی‌سنجد.

این گزارش آزمون synthetic را ثبت می‌کند و تأیید عملیاتی یا production محسوب نمی‌شود.
