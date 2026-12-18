# راهنمای ادامهٔ توسعه AutoYar

## مبنا

- شاخهٔ integration از `main` به SHA اولیهٔ `bff4a40396158c92061332764d5ce52a8e17172d` ساخته شده و source ZIP محلی ۰٫۳٫۰ را با حفظ پنل v1 ادغام می‌کند.
- وضعیت فعلی در `DEVELOPMENT_STATUS.md` و آزمون‌ها در `TEST_REPORT.md` ثبت شده‌اند.
- workflow نسخهٔ ۲ و صفحات `fixtures/` synthetic هستند؛ به سامانهٔ واقعی وصل نشوید.

## ترتیب بعدی

1. پیش از push، `git fetch --all --tags` کنید و تغییر remote تازه را ادغام کنید.
2. `desktop/extension/` را byte-for-byte با `extension/` مقایسه کنید.
3. Node tests، DOM test و Chromium E2E را اجرا کنید. Chrome نصب‌شده را فقط در صورت مجاز بودن policy همان محیط آزمایش کنید.
4. CIهای Windows build، browser E2E و security را اجرا کنید؛ artifactها و checksumها را بازبینی کنید.
5. PR بسازید، کنترل‌ها را بررسی کنید و فقط در صورت پذیرش repository merge کنید.
6. پس از merge و ساخت Windows x64، وضعیت امضا، release assets و محدودیت‌ها را منتشر کنید.
7. وضعیت Native Messaging را از روی Host/Chrome واقعی بررسی کنید؛ UI Windows فقط نصب و اتصال را هدایت می‌کند و ضبط/بازپخش در افزونه می‌ماند. Durable queue و Enterprise را مستقل از رابط ادامه دهید. تا داشتن کلید و ID افزونه، بستهٔ سازمانی ادعا نشود.

## خط قرمزهای مهندسی

- اجرای code string یا command از workflow/page ممنوع.
- دادهٔ PII، password، token یا تصویر واقعی وارد fixture، report و repository نشود.
- نتیجهٔ مبهم عملیات تغییردهنده را retry نکنید.
- selector و origin خطیار را حدس نزنید؛ دسترسی واقعی و تأیید مالک سامانه لازم است.
- وضعیت «implemented» را از روی وجود UI یا فایل نتیجه نگیرید؛ فقط نتیجهٔ observable و آزمون‌پذیر را ثبت کنید.
