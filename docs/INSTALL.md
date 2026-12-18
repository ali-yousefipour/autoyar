# نصب افزونهٔ آزمایشی

## Chrome Load unpacked

1. پوشهٔ `extension` را در یک مسیر ثابت استخراج یا clone کنید؛ با تغییر مسیر ممکن است شناسهٔ افزونه و داده‌های Chrome تغییر کنند.
2. Chrome را باز کنید و به `chrome://extensions` بروید.
3. Developer mode را روشن کنید، Load unpacked را بزنید و پوشهٔ `extension` را انتخاب کنید.
4. از آیکون افزونه، Studio را باز کنید. برای workflow v1 از پیوند «حالت سازگاری» استفاده کنید.
5. دسترسی host را فقط برای origin آزمایشی موردنیاز قبول کنید.

این روش نیازمند Developer mode و اقدام دستی است. نصب از Web Store یا سیاست سازمانی در این نسخه فراهم نشده است. شناسهٔ پایدار extension و update URL نداریم.

## راه‌انداز Windows و میزبان Native Messaging

برنامهٔ Windows فایل‌های extension را در تنظیمات کاربر کپی می‌کند و راهنمای Load unpacked را نشان می‌دهد؛ این تأیید در Chrome دستی است. پس از بارگیری extension، شناسهٔ کارت AutoYar را کپی و در صفحهٔ «راه‌اندازی افزونه» وارد کنید تا اتصال اختیاری کتابخانهٔ محلی در HKCU ثبت شود. Studio را می‌توانید از دکمهٔ Chrome یا آیکن افزونه باز کنید؛ ضبط، بازبینی و replay در Studio انجام می‌شود. برای حذف اتصال، «حذف ثبت این میزبان» را از برنامه بزنید؛ فایل‌های کتابخانه حذف نمی‌شوند. راهنمای مرحله‌به‌مرحله در [Native Messaging](NATIVE_MESSAGING.md) است.

این برنامه فقط رابط راه‌اندازی/اتصال است؛ installer گرافیکی، Repair، مهاجرت خودکار پروفایل Chrome یا اجرای workflow از Desktop ندارد. WebView2 سیستم Windows لازم است. کلید عمومی ثابت extension ارائه نشده است؛ مسیر unpacked را جابه‌جا نکنید چون ممکن است ID عوض شود. نسخهٔ `v0.5.0` launcher کنسولی بود؛ GUI اصلاح‌شده در نامزد `v0.6.1` و پس از انتشار در [Release آزمایشی](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.6.1) قرار می‌گیرد. فایل‌های Windows امضای Authenticode ندارند.

## داده و upgrade

workflowهای v1 در `chrome.storage.local` و وابسته به شناسهٔ extension هستند. از پنل قبلی export دستی قبل از جابه‌جایی مسیر تهیه کنید. مهاجرت خودکار بین شناسه‌های Chrome پیاده نشده است. ابتدا روی profile و صفحات ساختگی آزمایش کنید.

## حذف

در `chrome://extensions` افزونه را Remove کنید. فایل extension استخراج‌شده و فایل‌های دانلودشدهٔ AutoYar جداگانه باقی می‌مانند و باید با بررسی کاربر پاک شوند. این پروژه حذف خودکار داده‌های profile یا Downloads را انجام نمی‌دهد.
