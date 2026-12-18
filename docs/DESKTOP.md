# برنامهٔ Windows

برنامهٔ Windows یک پنجرهٔ Wails روی WebView2 سیستم دارد. رابط فارسی RTL برای خانه و وضعیت اجزا، راهنمای بارگذاری دستی افزونه، اتصال اختیاری Native Messaging و عیب‌یابی طراحی شده است. ضبط، بازبینی و replay در Studio افزونه انجام می‌شود.

- حالت معمولی: فایل‌های افزونه در `%APPDATA%\AutoYar\extension-0.3.0` مستقر می‌شوند تا مسیر و شناسهٔ unpacked قبلی باقی بماند.
- حالت Portable: `extension-0.3.0` کنار executable مستقر می‌شود.
- `--extract` فقط استخراج و خروج است؛ `--portable --extract` مسیر portable را smoke-test می‌کند.
- اتصال اختیاری فقط برای کتابخانهٔ محلی است. شناسهٔ افزونه را از `chrome://extensions` کپی کنید؛ برنامهٔ GUI فقط همان کاربر را در HKCU ثبت می‌کند.
- پیش از ثبت یا حذف، درخواست در `%APPDATA%\AutoYar\native-host-operation.json` ثبت می‌شود. اگر نتیجه مبهم باشد، وضعیت `uncertain` می‌ماند و دکمه‌های تغییر تا بررسی دوبارهٔ Registry غیرفعال می‌شوند. اگر کلید به manifest دیگری اشاره کند، وضعیت `conflict` نشان داده می‌شود و برنامه کلید را جایگزین یا حذف نمی‌کند.
- دکمهٔ بازکردن مستقیم Studio تنها وقتی فعال است که Chrome و میزبان ثبت‌شده در دسترس باشند. پس از Load unpacked می‌توانید Studio را همیشه از آیکن افزونه باز کنید.

Native Host فقط handshake/status و انتقال workflow v2 را فراهم می‌کند؛ صف و اجرای workflow از Desktop، scheduler، installer بومی و نصب خودکار افزونه ارائه نشده‌اند. build ویندوز bindingهای Wails و آزمون ساختگی stdio را اجرا می‌کند. آزمون واقعی پنجره روی WebView2، ثبت Registry و Chrome نصب‌شده همچنان جداگانه لازم است. جزئیات در [Native Messaging](NATIVE_MESSAGING.md) است.

برای ساخت و آزمون از [راهنمای Build](BUILD.md) استفاده کنید؛ پیش از ساخت، `desktop/extension/` باید byte-for-byte با `extension/` برابر باشد.
