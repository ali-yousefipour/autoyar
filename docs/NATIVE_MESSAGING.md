# Native Messaging — وضعیت: پیاده‌سازی نشده

این نسخه بین Windows launcher و Chrome extension اتصال Native Messaging برقرار نمی‌کند. هیچ Native Host manifest، Windows Registry key یا protocol handler در مخزن نیست. `desktop/main.go` فقط فایل‌ها را کپی و Chrome را راهنمایی می‌کند.

برای پیاده‌سازی بعدی باید موارد زیر طراحی و آزموده شوند:

- JSON UTF-8 با length prefix چهار بایتی، سقف اندازه و version negotiation.
- request/response ID، timeout، heartbeat، reconnect و مدیریت هم‌زمانی.
- allowlist برای extension ID ثابت؛ دریافت ID مستلزم public key پایدار است.
- allowlist فرمان‌ها و مسیر فایل، اعتبارسنجی schema و جلوگیری از اجرای shell/code دلخواه.
- ثبت/حذف کنترل‌شدهٔ manifest و Registry، Repair و upgrade.
- E2E Windows واقعی برای disconnect، پیام ناقص/بزرگ، origin غیرمجاز و restart.

تا پیش از داشتن ID و کلید پایدار افزونه و آزمون‌های بالا، نصب Native Host یا پشتیبانی سازمانی را اعلام نکنید.
