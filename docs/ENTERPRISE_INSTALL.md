# بستهٔ ارزیابی سازمانی — نصب اجباری مسدود است

آرشیو `AutoYar-0.4.0-Enterprise.zip` برای ارزیابی IT شامل فایل‌های افزونهٔ unpacked و همین راهنما است. این آرشیو بستهٔ نصب اجباری سازمانی نیست و CRX معتبر تولید نمی‌کند. manifest افزونه `key` ثابت ندارد، بنابراین ID پایدار برای `ExtensionSettings` یا `ExtensionInstallForcelist` قابل ثبت نیست. کلید CRX، Update Manifest میزبانی‌شده و کانال Chrome Web Store نیز در دسترس نیستند.

محتوای extension در این آرشیو فقط برای توسعه یا ارزیابی کنترل‌شده قابل Load unpacked است و معادل نصب Enterprise نیست. این bundle هیچ سیاست Chrome یا Registry را تغییر نمی‌دهد.

پیش‌نیازهای Release سازمانی:

1. تولید/نگهداری امن کلید خصوصی CRX خارج از GitHub.
2. ساخت و امضای CRX با همان کلید و تعیین ID ثابت.
3. میزبانی امن Update Manifest و artifactها.
4. ارائهٔ policy template بدون placeholder و تست روی Windows/Chrome سازمان.
5. مسیر rollback و upgrade و بررسی حفظ دادهٔ profile.
