# راهنمای توسعه‌دهنده

## پیش‌نیازها

- Node.js 22+ برای آزمون‌های واحد.
- Python و Playwright/Chromium برای آزمون DOM و extension E2E.
- Go برای ساخت راه‌انداز کنسولی Windows.
- Chrome برای نصب دستی؛ Chrome واقعی ممکن است طبق policy میزبان اجازهٔ extension automation ندهد.

## مسیرهای اصلی

- `extension/core.mjs`: اعتبارسنجی v1 و checkpointهای ساده.
- `extension/panel.mjs`: UI سازگاری v1.
- `extension/runner-v2.mjs`: schema و interpreter declarative.
- `extension/studio.mjs`: Library، recording، inputs و اجرای v2.
- `extension/worker.mjs`: مرز پیام‌ها و تزریق recorder v1/v2.
- `extension/content*.js`: adapter DOM.
- `fixtures/`: صفحات و تصویر synthetic.
- `desktop/main.go`: راه‌انداز کنسولی، نه app GUI.

ابتدا `AGENTS.md`، [معماری](ARCHITECTURE.md)، [امنیت](SECURITY.md) و [وضعیت](DEVELOPMENT_STATUS.md) را بخوانید. دستورهای build و test در [BUILD.md](BUILD.md) است.

## تغییر extension

اگر فایل extension تغییر کرد، نسخهٔ موردنظر برای embed را در `desktop/extension/` همسان کنید. آزمون واحد و Chromium E2E را اجرا کنید. آزمون Chrome نصب‌شده و fixture Chromium را جدا گزارش دهید.
