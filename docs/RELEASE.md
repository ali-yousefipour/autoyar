# فرایند انتشار

## پیش‌شرط‌ها

- PR تغییرات Integration با CI موفق و merge مجاز.
- نسخهٔ `manifest.json`، CHANGELOG و نام بسته‌ها هماهنگ باشند.
- Windows build و smoke test، Chromium E2E، بررسی diff و secret scan موفق باشند.
- امضای EXE در نبود گواهی صریحاً unsigned ثبت شود.
- سناریوی خطیار و Enterprise فقط پس از پیش‌نیازهای `DEVELOPMENT_STATUS.md` ارائه شوند.

## خروجی مورد انتظار

Workflow انتشار باید setup launcher کنسولی، افزونهٔ Chrome zip، portable extension bundle، سورس، بستهٔ ارزیابی سازمانی، گزارش آزمون، SBOM و SHA256 تولید کند. `Enterprise.zip` فقط شامل extension و راهنمای ارزیابی است؛ تا زمان داشتن CRX امضاشده و ID ثابت، نصب اجباری سازمانی ارائه نمی‌کند.

نسخهٔ ۰٫۵٫۰ آزمایشی است و GitHub Release باید با وضعیت Pre-release منتشر شود. tag `v0.5.0` فقط پس از ادغام commit تأییدشده ساخته می‌شود؛ `v0.4.0` منتشرشده بازنویسی نمی‌شود. Release باید از workflow tag ایجاد شود و checksumها و unsigned بودن فایل‌های Windows را توضیح دهد. پس از انتشار، تمام assetها دانلود و هش آن‌ها با `SHA256SUMS.txt` تطبیق داده شوند.

تا پیش از اجرا و بررسی workflow، لینک Release یا دانلودی را اعلام نکنید.
