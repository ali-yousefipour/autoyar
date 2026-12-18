# ایرادها و محدودیت‌های شناخته‌شده

- Chrome نصب‌شده در آزمون محلی Service Worker افزونه را شروع نکرد؛ علت قطعی پیدا نشده است. آزمون Chromium Playwright موفق بود.
- E2E به‌کمک manifest موقت با دو host محلی از پیش مجاز اجرا می‌شود؛ UI مجوز اختیاری Chrome به‌تنهایی پوشش داده نشده است.
- Go در PATH محیط محلی نبود و دریافت مستقیم آرشیو Go پاسخ 404 داد؛ EXE محلی ساخته/اجرا نشده است.
- برنامهٔ Windows GUI فارسی روی WebView2 سیستم دارد؛ نمایش پنجره روی Windows و ثبت Native Messaging با Chrome نصب‌شده هنوز آزمایش نشده‌اند.
- Native Messaging در شاخهٔ توسعه فقط handshake/status و انتقال کتابخانهٔ workflow را دارد؛ نصب واقعی Chrome و Registry هنوز تأیید نشده و فرمان‌های اجرا، ضبط و صف وجود ندارند.
- Scheduler، durable queue و resume پس از restart وجود ندارند.
- Studio افزونه Canvas بلوک‌های v2 را با Drag & Drop، undo/redo و فرم‌های قابل‌ویرایش پشتیبانی می‌کند؛ drag واقعی ماوس در Chrome، جابه‌جایی بین شاخه‌های تودرتو و GUI بومی Windows هنوز تأیید/پیاده نشده‌اند.
- ضبط click، fill، select تک‌گزینه‌ای و checkbox را پوشش می‌دهد؛ مقدار کنترل‌ها ذخیره نمی‌شود. keyboard، navigation، دانلود، بارگذاری فایل و رویدادهای مرورگر دیگر ضبط نمی‌شوند.
- Selectorها CSS هستند؛ XPath/ARIA fallback، iframe و shadow DOM پشتیبانی کامل ندارند.
- فایل Excel، CSV چندستونه، import/export امن دسته‌ای، SHA-256 عمومی و cleanup خودکار فایل موقت وجود ندارد.
- ویدیوی CAPTCHA/MFA یا احراز هویت را خودکار نمی‌کند؛ توقف دستی الزامی است.
- fixture مقصد save را در سرور واقعی ثبت نمی‌کند. postcondition DOM معادل تأیید backend نیست.
- سناریوی خطیار تا دریافت دسترسی رسمی و selectorهای تأییدشده مسدود است.
- ID افزونه و کلید امضا ثابت نیست؛ Web Store/Enterprise package قابل انتشار نیست.
