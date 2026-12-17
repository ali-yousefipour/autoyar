# راه‌انداز Desktop

`desktop/main.go` یک راه‌انداز کنسولی Go است؛ UI بومی، DPI، theme یا scheduler ندارد. فایل‌های افزونه را در AppData کاربر می‌گذارد و به کاربر راهنمای Load unpacked می‌دهد.

- گزینهٔ ۱ صفحهٔ `chrome://extensions` را باز می‌کند.
- گزینهٔ ۲ پس از ثبت Native Host، Studio افزونه را باز می‌کند؛ بدون ثبت، ویرایشگر JSON آفلاین را باز می‌کند.
- گزینهٔ ۵ host را برای extension ID واردشده در Registry کاربر جاری ثبت می‌کند.
- گزینهٔ ۶ ثبت Registry را حذف می‌کند.

Native Host فقط handshake/status و انتقال workflow v2 را فراهم می‌کند؛ صف و اجرای workflow از Desktop، GUI، scheduler، installer بومی و نصب خودکار افزونه ارائه نشده‌اند. آزمون ثبت Registry/Chrome نصب‌شده برای شاخهٔ توسعه هنوز لازم است. جزئیات در [Native Messaging](NATIVE_MESSAGING.md) است.

برای ساخت و آزمون از [راهنمای Build](BUILD.md) استفاده کنید؛ پیش از ساخت، `desktop/extension/` باید byte-for-byte با `extension/` برابر باشد.
