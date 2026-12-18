# فرایند انتشار

## پیش‌شرط‌ها

- PR تغییرات Integration با CI موفق و merge مجاز.
- نسخهٔ `manifest.json`، CHANGELOG و نام بسته‌ها هماهنگ باشند.
- Windows build و smoke test، Chromium E2E، بررسی diff و secret scan موفق باشند.
- امضای EXE در نبود گواهی صریحاً unsigned ثبت شود.
- سناریوی خطیار و Enterprise فقط پس از پیش‌نیازهای `DEVELOPMENT_STATUS.md` ارائه شوند.

## خروجی مورد انتظار

Workflow انتشار باید Setup و Portable GUI executable، افزونهٔ Chrome zip، portable extension bundle، سورس، بستهٔ ارزیابی سازمانی، گزارش آزمون، SBOM و SHA256 تولید کند. رابط Windows فقط نصب/اتصال را هدایت می‌کند؛ `Enterprise.zip` فقط شامل extension و راهنمای ارزیابی است و تا زمان داشتن CRX امضاشده و ID ثابت، نصب اجباری سازمانی ارائه نمی‌کند.

نسخهٔ ۰٫۵٫۰ آزمایشی است و tag تاریخی آن دست‌نخورده می‌ماند. انتشار بعدی `v0.6.0` فقط پس از ادغام commit تأییدشده و موفقیت آزمون‌های Node، DOM، Chromium و Windows build/native-host pipe smoke ساخته می‌شود. Release workflow روی tag `v0.6.0` اجرا شود؛ checksumها و unsigned بودن فایل‌های Windows را توضیح دهد. پس از انتشار، تمام assetها دانلود و هش آن‌ها با `SHA256SUMS.txt` تطبیق داده شوند.

## انتشار ۰٫۶٫۰

- [Release AutoYar v0.6.0](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.6.0) با tag روی commit `526024eaefb82a4e83c539461c6de0079482159f` و workflow run `50262845557` منتشر شد؛ انتشار prerelease و فایل‌های Windows unsigned هستند.
- ۹ asset دانلود شدند؛ digest همه با GitHub metadata و هشت checksum موجود در `SHA256SUMS.txt` با فایل‌های متناظر برابر بود. [گزارش آزمون](TEST_REPORT.md) نام، اندازه و checksum همهٔ assetها را ثبت می‌کند.

## انتشار ۰٫۵٫۰

- Release: [AutoYar v0.5.0](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.5.0)، پیش‌انتشار آزمایشی.
- Tag روی commit `7cc4fe8b6b564af1cbb9e4c1f0f22a958902956c` است؛ Release workflow run `50185990364` با موفقیت تمام شد.
- ۹ asset دریافت شدند و هر ۸ ورودی `SHA256SUMS.txt` به‌علاوهٔ digest خود فایل checksum با metadata رسمی GitHub تطبیق داده شد. نسخهٔ محلی در `dist/v0.5.0/` نگهداری می‌شود.
- Setup و Portable در v0.5.0 launcher کنسولی بودند و unsigned هستند.

تا پیش از اجرا و بررسی workflow، لینک Release یا دانلودی را اعلام نکنید.
