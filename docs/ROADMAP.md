# نقشهٔ راه و معیارها

| مرحله | وضعیت فعلی | معیار تکمیل |
|---|---|---|
| همسان‌سازی مخازن | PARTIAL | archive محلی روی شاخهٔ integration ادغام شده؛ PR، merge و sync نهایی لازم است. |
| بازیابی وضعیت توسعه | VERIFIED | وضعیت هر ماژول در `DEVELOPMENT_STATUS.md` ثبت شده است. |
| معماری | PARTIAL | لایه‌های افزونه روشن‌اند؛ سرویس‌های Desktop/IPC/Queue جدا وجود ندارند. |
| رابط Windows | NOT_IMPLEMENTED | برنامهٔ GUI بومی با workflow designer، صف و تنظیمات کاربر لازم است. |
| Native Messaging | NOT_IMPLEMENTED | Host ویندوز، پروتکل versioned، registry و extension ID پایدار لازم است. |
| ضبط رویداد | PARTIAL | click/fill چندتب؛ select, keyboard, navigation, download/upload recording و fallback selectorها کامل نیستند. |
| Workflow editor | PARTIAL | JSON editor با نمایش محدود مراحل؛ drag/drop و undo/redo ندارند. |
| موتور اجرای event-driven | VERIFIED (synthetic) | آزمون DOM و E2E ساختگی موفق؛ مقصد واقعی یا Chrome نصب‌شده تأیید نشده است. |
| صف و recovery | PARTIAL | journal محدود؛ Durable Queue و resume پس از restart لازم است. |
| منابع داده و فایل | PARTIAL | ورودی CSV تک‌ستونه و PNG/JPEG ساختگی؛ XLSX، SHA-256 عمومی و cleanup لازم است. |
| سناریوی خطیار | BLOCKED | مجوز و محیط test واقعی، selectorهای تأییدشده و کنترل هویت لازم است. |
| نصب و upgrade | PARTIAL | Load unpacked دستی و راه‌انداز کنسولی؛ نصب/حذف GUI و registry کامل نیست. |
| زمان‌بندی | NOT_IMPLEMENTED | برنامه‌ریز محلی و جلوگیری از هم‌پوشانی Job لازم است. |
| QA | PARTIAL | ۲۶ آزمون واحد و Chromium E2E ساختگی؛ Chrome واقعی و recovery Windows لازم است. |
| ساخت Windows | BLOCKED (local) | Go در محیط محلی موجود نبود؛ Windows CI باید EXE را build و smoke-test کند. |
| امنیت و امضا | PARTIAL | محدودسازی origin و توقف در ابهام؛ ممیزی کامل و Authenticode certificate موجود نیست. |
| CI/CD | PARTIAL | CI اولیه در main موفق؛ workflowهای browser, Windows, security و release باید اجرا شوند. |
| مستندات | PARTIAL | مستندات current و status ایجاد شدند؛ باید با نتایج CI/release همگام شوند. |
| انتشار | NOT_IMPLEMENTED | PR، merge، tag، Release و assetهای واقعی لازم است. |
| sync نهایی | NOT_IMPLEMENTED | `main` محلی و `origin/main` باید پس از merge یکسان و clean باشند. |

جزئیات قابل حسابرسی در [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) و [TEST_REPORT.md](TEST_REPORT.md) است.
