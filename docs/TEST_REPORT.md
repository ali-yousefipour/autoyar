# گزارش آزمون AutoYar

آخرین آزمون محلی تغییرهای Canvas: ۲۰۲۶-۱۲-۱۸ روی Windows، Node.js 22.23.1، Python 3.14.6 و Chromium همراه Playwright 1.56.1.

## نتیجهٔ محلی

- node --test tests/*.test.mjs: ۳۳ موفق، ۰ ناموفق؛ شامل regression برای اعتبارسنجی دوبارهٔ literalها.
- python tests/dom_test.py: سه سناریوی موفق؛ تأخیر DOM، دریافت/بارگذاری تصویر ساختگی، لغو و رد selector مبهم.
- python tests/browser_test.py: موفق روی Chromium همراه Playwright. رویدادهای DataTransfer مصنوعی افزودن بلوک و reorder، Undo/Redo و تکمیل postcondition ضبط‌شده را بررسی کردند. انتقال تصویر بین دو origin ساختگی و ضبط بدون مقدار ورودی نیز موفق بود.
- harness برای جلوگیری از پنجرهٔ مجوز، دو origin ساختگی localhost را موقتاً از قبل مجاز کرد؛ تعامل UI مجوز اختیاری اندازه‌گیری نشد.
- node --check برای همهٔ فایل‌های JS/MJS افزونه و parse هر دو manifest: موفق.
- بررسی SHA-256 شانزده فایل extension در برابر desktop/extension: همه برابر.
- node scripts/secret-scan.mjs: ۸۷ فایل بررسی‌شده، بدون match.
- git diff --check: موفق.
- PR #7 ادغام شد در 5fbdf562cea981021daf7b5818b0149f2e04e9c0؛ چهار workflow روی head PR سبز شدند.
- CI run 22: https://github.com/ali-yousefipour/autoyar/actions/runs/50176120181
- Windows Build run 21: https://github.com/ali-yousefipour/autoyar/actions/runs/50176120308
- Browser E2E run 21: https://github.com/ali-yousefipour/autoyar/actions/runs/50176120343
- Security run 21: https://github.com/ali-yousefipour/autoyar/actions/runs/50176120243
- هر چهار workflow پس از merge روی main و SHA ادغام نیز موفق شدند.
- main CI run 23: https://github.com/ali-yousefipour/autoyar/actions/runs/50176489424
- main Windows Build run 22: https://github.com/ali-yousefipour/autoyar/actions/runs/50176489376
- main Browser E2E run 22: https://github.com/ali-yousefipour/autoyar/actions/runs/50176489357
- main Security run 22: https://github.com/ali-yousefipour/autoyar/actions/runs/50176489295
- Chromium همراه Playwright معادل Chrome نصب‌شده یا آزمون تعامل ماوس کاربر نیست.

در توسعه، اعتبارسنجی مجدد workflowهای دارای literal و پیش‌نویس recorder با postcondition ناقص شناسایی و اصلاح شدند. پیش‌نویس recorder تا تکمیل شرط، از مسیر اعتبارسنجی و اجرا عبور نمی‌کند.

## شواهد Native Messaging ادغام‌شده در main

PR #6 با squash در commit c1e566335791b4ea6864c6ee359b304283313b53 ادغام شد. چهار workflow روی head نهایی PR سبز شدند:

- CI run 20: https://github.com/ali-yousefipour/autoyar/actions/runs/50169589406
- Windows Build run 19: https://github.com/ali-yousefipour/autoyar/actions/runs/50169589580
- Browser E2E run 19: https://github.com/ali-yousefipour/autoyar/actions/runs/50169589411
- Security run 19: https://github.com/ali-yousefipour/autoyar/actions/runs/50169589675

Windows Build از Go 1.27.5، go test، go vet، ساخت x64 و smoke extraction بسته‌های Setup و Portable استفاده کرد و SHA-256 شانزده فایل extension را کنترل کرد. Artifact نه‌فایلی Windows برابر 5,073,979 بایت فشرده بود؛ digest برابر c5a774474d0aa4e0378f8994031621f6a4535b61dfd24c19b52bf50e374990c5 است. دانلود Artifact: https://github.com/ali-yousefipour/autoyar/actions/runs/50168887467/artifacts/17168524363

این CI، اجرای نصب‌کنندهٔ تعاملی، ثبت واقعی Registry، اتصال Chrome نصب‌شده یا امضای Authenticode را اثبات نمی‌کند. Go روی ماشین محلی نصب نیست.

## نسخهٔ منتشرشدهٔ قبلی

Release و tag نسخهٔ v0.4.0 prerelease پیش از ادغام Native Messaging ساخته شدند. نه asset و هشت checksum آن زمان دریافت و تأیید شدند؛ این release شامل Native Host ادغام‌شده یا Canvas جاری نیست و tag بازنویسی نشده است.

## بررسی‌های انجام‌نشده

- Chrome نصب‌شده، ثبت HKCU و اتصال Native Messaging در این محیط عملاً تأیید نشده‌اند.
- Canvas با رویدادهای synthetic مرورگر آزموده شد؛ آزمون دستی drag با ماوس در Chrome واقعی انجام نشده است.
- Windows launcher هنوز رابط GUI بومی ندارد؛ صف پایدار و recovery پس از راه‌اندازی مجدد، scheduler و XLSX پیاده نشده‌اند.
- سناریوی واقعی خطیار انجام نشده است؛ آزمون‌ها فقط از fixture و دادهٔ ساختگی استفاده می‌کنند.
- EXEهای قبلی unsigned هستند؛ گواهی Authenticode موجود نیست.

این گزارش وضعیت شاخه و محیط آزمون را تفکیک می‌کند و تأیید عملیاتی/production محسوب نمی‌شود.
