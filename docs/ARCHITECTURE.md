# معماری AutoYar

## هدف
محصول مستقل برای ضبط یک فرایند مجاز در مرورگر، تبدیل آن به دستورهای قابل تنظیم، اجرای دسته‌ای و بازیابی امن. نخستین سناریو: راننده فاقد تصویر در خطیار → جستجو با کد ملی در سامانه جامع تاکسیرانی → تطبیق هویت → دریافت تصویر → بارگذاری در پرونده درست → تأیید ثبت.

## تصمیم‌های فنی
- Chrome Manifest V3؛ Side Panel؛ Service Worker برای هماهنگی و ذخیره وضعیت، Content Script برای تعامل DOM.
- هسته اولیه JavaScript ES modules بدون وابستگی؛ در ادامه TypeScript سخت‌گیرانه و schema نسخه‌دار، مهاجرت تدریجی بدون شکستن گردش‌کارهای قبلی. React صرفاً در صورت نیاز و پس از ارزیابی حجم.
- دسترسی اختیاری به origin، بدون all_urls دائمی. دامنه سامانه جامع باید توسط اپراتور مجاز تعیین شود.
- ذخیره تعریف گردش‌کار در chrome.storage.local، نشست ضبط و checkpoint در storage.session در MVP؛ در نسخه پایدار IndexedDB با تراکنش، journal ماندگار و پاک‌سازی داده حساس.
- Native Messaging اختیاری برای مدیریت فایل در ویندوز (C#/.NET)، فقط در صورت نیاز به مسیر دلخواه یا فایل‌های محلی خارج از امکانات مرورگر. نخست از Downloads API و Blob در چارچوب مجوزها استفاده شود؛ مسیر Downloads نسبی است. ثبت native host و allowlist شناسه افزونه مستند شود.

## لایه‌ها
1. UI: فهرست گردش‌کار، ضبط، ویرایشگر، متغیر، کنترل اجرا، گزارش.
2. Recorder: event capture برای click/change/navigation، ثبت locator و نوع فرمان؛ عدم ذخیره مقدار ورودی.
3. Workflow compiler: اعتبارسنجی schema، کنترل دامنه و نسخه، بررسی متغیرها، حلقه و شرط.
4. Runner: ماشین وضعیت deterministic، هر مرحله دارای پیش‌شرط، timeout، نتیجه، postcondition و checkpoint.
5. Browser adapter: مدیریت tab alias، frame، DOM و SPA، انتظار MutationObserver + بررسی دوره‌ای محدود؛ بررسی تصویر با complete/naturalWidth؛ هیچ sleep ثابت برای ترتیب عملیات.
6. File adapter: دریافت مجاز فایل، بررسی MIME/اندازه/هش، ذخیره موقت، آپلود از طریق File/DataTransfer در صورت سازگاری یا ورودی دستی/Native Messaging؛ عدم دور زدن محدودیت سایت.
7. Job repository: صف، شناسه پایدار رکورد، deduplication، بازیابی، آمار و export بدون PII پیش‌فرض.

## حالت‌ها
idle → recording → ready → running → waiting → succeeded / failed / paused / uncertain.
پیش از هر side effect ثبت intent؛ پس از تأیید postcondition ثبت نتیجه. اگر پاسخ قطع شد، وضعیت uncertain و ابتدا reconciliation، نه تکرار کورکورانه کلیک یا آپلود.
در MVP هر کلیک ممکن است اثر جانبی داشته باشد: checkpoint پیش از ارسال و توقف در وضعیت نامطمئن. تأیید معنایی عملیات هنوز پیاده نشده است.

## قرارداد گردش‌کار
نسخه 1 در MVP: origin، نام، steps شامل click/fill با selector و fingerprint و نام متغیر. مراحل آینده: extract, wait, navigate, switchTab, loop, if, download, upload, assert, reconcile, report.
انتخاب عنصر: locator یکتا با fingerprint؛ در MVP مسیر ساختاری شکننده است. نسخه بعدی locatorهای پایدار data-testid، label، role، CSS و XPath و امتیاز اطمینان؛ در ابهام توقف و عدم انتخاب حدسی.
## جریان انتقال تصویر
فهرست مجاز رانندگان → حذف موارد دارای تصویر → خواندن شناسه رکورد و کد ملی در حافظه → جستجوی مجاز → تأیید دقیق تطابق کد ملی و نتیجه یکتا → کنترل نوع/اندازه تصویر → ثبت فایل موقت با شناسه غیرحساس → باز کردن پرونده صحیح → بررسی مجدد هویت و عدم وجود تصویر → بارگذاری → تأیید سرور/بازخوانی تصویر → حذف فایل موقت و ثبت نتیجه کمینه.
عدم وجود/عدم تطابق/نتیجه چندگانه به صف بررسی دستی. درخواست‌ها ترتیبی، نرخ محدود و مطابق سیاست دو سامانه.
