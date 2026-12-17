# نصب افزونهٔ آزمایشی

## Chrome Load unpacked

1. پوشهٔ `extension` را در یک مسیر ثابت استخراج یا clone کنید؛ با تغییر مسیر ممکن است شناسهٔ افزونه و داده‌های Chrome تغییر کنند.
2. Chrome را باز کنید و به `chrome://extensions` بروید.
3. Developer mode را روشن کنید، Load unpacked را بزنید و پوشهٔ `extension` را انتخاب کنید.
4. از آیکون افزونه، Studio را باز کنید. برای workflow v1 از پیوند «حالت سازگاری» استفاده کنید.
5. دسترسی host را فقط برای origin آزمایشی موردنیاز قبول کنید.

این روش نیازمند Developer mode و اقدام دستی است. نصب از Web Store یا سیاست سازمانی در این نسخه فراهم نشده است. شناسهٔ پایدار extension و update URL نداریم.

## راه‌انداز Windows قدیمی

سورس `desktop/main.go` فقط یک راه‌انداز کنسولی است که extension را در تنظیمات کاربر کپی می‌کند، صفحهٔ extensions را باز می‌کند و کاربر باید خودش Load unpacked را تأیید کند. Repair، Uninstall، registry host و حفظ/مهاجرت خودکار پروفایل Chrome ندارد. آن را نصب‌کنندهٔ GUI یا Native Host معرفی نکنید.

## داده و upgrade

workflowهای v1 در `chrome.storage.local` و وابسته به شناسهٔ extension هستند. از پنل قبلی export دستی قبل از جابه‌جایی مسیر تهیه کنید. مهاجرت خودکار بین شناسه‌های Chrome پیاده نشده است. ابتدا روی profile و صفحات ساختگی آزمایش کنید.

## حذف

در `chrome://extensions` افزونه را Remove کنید. فایل extension استخراج‌شده و فایل‌های دانلودشدهٔ AutoYar جداگانه باقی می‌مانند و باید با بررسی کاربر پاک شوند. این پروژه حذف خودکار داده‌های profile یا Downloads را انجام نمی‌دهد.
