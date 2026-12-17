# راه‌انداز Desktop — نسخهٔ تاریخی 0.3.0

این فایل، راه‌انداز کنسولی بستهٔ محلی ۰٫۳٫۰ را شرح می‌دهد. نام «Desktop» به معنی UI بومی یا Native Messaging نیست؛ وضعیت فعلی در [معماری](ARCHITECTURE.md) آمده است.
نصب‌کننده کنسولی Windows x64 با Go و فایل‌های تعبیه‌شده. فایل‌ها در AppData کاربر مستقر می‌شوند. گزینه 1 صفحه chrome://extensions را باز می‌کند؛ Developer mode و Load unpacked باید توسط کاربر تأیید شوند. گزینه 2 ویرایشگر آفلاین JSON را در Chrome باز می‌کند؛ خروجی باید در پنل افزونه وارد و اعتبارسنجی شود. زمان‌بندی خودکار، ارتباط زنده Native Messaging و نصب بی‌صدا پیاده نشده‌اند. اجرای Windows و نصب واقعی Chrome آزمون نشده است. نسخه بدون امضای دیجیتال است.
ساخت: از desktop دستور GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -o AutoYar-Setup.exe main.go را اجرا کنید. قبل از ساخت، پوشه extension را با desktop/extension همگام کنید.
