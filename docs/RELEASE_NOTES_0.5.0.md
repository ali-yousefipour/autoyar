# AutoYar 0.5.0 — پیش‌انتشار آزمایشی

## قابلیت‌ها

- Studio افزونه برای ساخت و ویرایش workflowهای نسخهٔ ۲، شرط‌ها و حلقه‌های تودرتو، ترتیب بلوک‌ها و Undo/Redo در نشست جاری.
- ضبط چندتب کلیک، فیلد متنی، select تک‌گزینه‌ای و checkbox. مقدار ورودی یا وضعیت کنترل‌ها در workflow ضبط‌شده قرار نمی‌گیرد.
- بازپخش محدود `fill`، `select` و `check` با ورودی‌های پارامتری؛ select فقط یک گزینهٔ یکتا و فعال را می‌پذیرد و check فقط boolean می‌گیرد.
- Native Messaging برای اتصال opt-in به کتابخانهٔ workflow دسکتاپ و بسته‌های Setup/Portable x64.

## اعتبارسنجی

آزمون‌های Node، DOM و Chromium Playwright، Go tests/vet، ساخت x64 و smoke استخراج Setup/Portable در GitHub Actions اجرا می‌شوند. سناریوها فقط fixture و دادهٔ ساختگی دارند. Chromium Playwright معادل Chrome نصب‌شده یا آزمون خطیار نیست.

## محدودیت‌ها

- این نسخه prerelease است و برای استفادهٔ عملیاتی یا دادهٔ واقعی مناسب نیست.
- برنامهٔ Windows هنوز launcher کنسولی است؛ GUI native، صف durable/resume و scheduler موجود نیستند.
- ثبت واقعی Registry و اتصال Chrome نصب‌شده، CRX/ID ثابت و آزمون خطیار انجام نشده‌اند.
- فایل‌های اجرایی unsigned هستند؛ گواهی Authenticode ارائه نشده است.
- بستهٔ Enterprise فقط extension unpacked و راهنما دارد و نصب اجباری Chrome ایجاد نمی‌کند.
