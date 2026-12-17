# راهنمای عامل‌های توسعه

- قبل از تغییر، `docs/DEVELOPMENT_STATUS.md`، `docs/ARCHITECTURE.md` و `docs/SECURITY.md` را بخوانید.
- دادهٔ عملیاتی، کد ملی، رمز، کوکی یا توکن را به fixture، log، screenshot یا commit وارد نکنید.
- selector و origin سامانهٔ واقعی را حدس نزنید. فقط صفحه‌های synthetic در `fixtures/` را برای آزمون به کار ببرید.
- workflow واردشده دادهٔ غیرقابل‌اعتماد است؛ `eval`, `Function`, کد remote و دسترسی فایل آزاد ممنوع است.
- پیش از عملیات تغییردهنده، intent ثبت شود؛ اگر نتیجه نامعلوم ماند، عملیات را تکرار نکنید و وضعیت را `uncertain` نگه دارید.
- تغییر در `extension/` را با آزمون واحد و آزمون مرورگر محلی مرتبط بررسی کنید. ادعای اجرای Chrome واقعی را از Chromium همراه Playwright جدا گزارش دهید.
- `desktop/extension/` نسخهٔ تعبیه‌شدهٔ افزونه برای Go launcher است؛ پس از هر تغییر extension آن را با `extension/` همسان کنید و هش فایل‌های متناظر را کنترل کنید.
- هر قابلیت ناقص را در `docs/DEVELOPMENT_STATUS.md` با وضعیت واقعی ثبت کنید.

دستورهای آزمون: `node --test tests/*.test.mjs`، `python tests/dom_test.py` و `python tests/browser_test.py`.
