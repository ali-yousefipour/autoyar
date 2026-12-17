# نصب افزونهٔ آزمایشی

## Chrome Load unpacked

1. پوشهٔ `extension` را در یک مسیر ثابت استخراج یا clone کنید؛ با تغییر مسیر ممکن است شناسهٔ افزونه و داده‌های Chrome تغییر کنند.
2. Chrome را باز کنید و به `chrome://extensions` بروید.
3. Developer mode را روشن کنید، Load unpacked را بزنید و پوشهٔ `extension` را انتخاب کنید.
4. از آیکون افزونه، Studio را باز کنید. برای workflow v1 از پیوند «حالت سازگاری» استفاده کنید.
5. دسترسی host را فقط برای origin آزمایشی موردنیاز قبول کنید.

این روش نیازمند Developer mode و اقدام دستی است. نصب از Web Store یا سیاست سازمانی در این نسخه فراهم نشده است. شناسهٔ پایدار extension و update URL نداریم.

## راه‌انداز Windows و میزبان Native Messaging

`desktop/main.go` یک راه‌انداز کنسولی است که extension را در تنظیمات کاربر کپی می‌کند و صفحهٔ extensions را باز می‌کند. Load unpacked را خود کاربر تأیید می‌کند. پس از بارگیری extension، شناسهٔ آن را بردارید و از گزینهٔ ۵ منوی برنامه برای ثبت اختیاری Native Host در HKCU استفاده کنید. Studio می‌تواند وضعیت و کتابخانهٔ workflow را با برنامه همگام کند. گزینهٔ ۶ ثبت را حذف می‌کند. راهنمای مرحله‌به‌مرحله در [Native Messaging](NATIVE_MESSAGING.md) است.

این راه‌انداز GUI، installer استاندارد، Repair، مهاجرت خودکار پروفایل Chrome یا اجرای workflow از Desktop نیست. کلید عمومی ثابت extension نیز هنوز ارائه نشده است؛ جابه‌جایی مسیر unpacked ممکن است ID را تغییر دهد.

## داده و upgrade

workflowهای v1 در `chrome.storage.local` و وابسته به شناسهٔ extension هستند. از پنل قبلی export دستی قبل از جابه‌جایی مسیر تهیه کنید. مهاجرت خودکار بین شناسه‌های Chrome پیاده نشده است. ابتدا روی profile و صفحات ساختگی آزمایش کنید.

## حذف

در `chrome://extensions` افزونه را Remove کنید. فایل extension استخراج‌شده و فایل‌های دانلودشدهٔ AutoYar جداگانه باقی می‌مانند و باید با بررسی کاربر پاک شوند. این پروژه حذف خودکار داده‌های profile یا Downloads را انجام نمی‌دهد.
