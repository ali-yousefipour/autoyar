# نقشهٔ راه و معیارها

| مرحله | وضعیت فعلی | معیار تکمیل |
|---|---|---|
| همسان‌سازی مخازن | VERIFIED | تغییرهای آرشیو و مستندات در PRهای ادغام‌شده ثبت شده‌اند؛ وضعیت مرجع انتشار در `REPOSITORY_SYNC.md` است. |
| بازیابی وضعیت توسعه | VERIFIED | وضعیت هر ماژول در `DEVELOPMENT_STATUS.md` ثبت شده است. |
| معماری | PARTIAL | پروتکل Native Host اکنون از runner افزونه جداست؛ سرویس Desktop GUI، صف durable و scheduler جدا هنوز وجود ندارند. |
| رابط Windows | NOT_IMPLEMENTED | برنامهٔ GUI بومی با workflow designer، صف و تنظیمات کاربر لازم است. |
| Native Messaging | PARTIAL | Host Go، framing نسخه‌دار، allowlist فرمان و extension origin، ثبت اختیاری HKCU، و ورود/خروج کتابخانه پیاده شده‌اند؛ آزمون نصب Chrome واقعی و کلید عمومی ثابت extension باقی است. |
| ضبط رویداد | PARTIAL | click/fill چندتب؛ select, keyboard, navigation, download/upload recording و fallback selectorها کامل نیستند. |
| Workflow editor | PARTIAL | JSON editor با نمایش محدود مراحل؛ drag/drop و undo/redo ندارند. |
| موتور اجرای event-driven | VERIFIED (synthetic) | آزمون DOM و E2E ساختگی موفق؛ مقصد واقعی یا Chrome نصب‌شده تأیید نشده است. |
| صف و recovery | PARTIAL | journal محدود؛ Durable Queue و resume پس از restart لازم است. |
| منابع داده و فایل | PARTIAL | ورودی CSV تک‌ستونه و PNG/JPEG ساختگی؛ XLSX، SHA-256 عمومی و cleanup لازم است. |
| سناریوی خطیار | BLOCKED | مجوز و محیط test واقعی، selectorهای تأییدشده و کنترل هویت لازم است. |
| نصب و upgrade | PARTIAL | Load unpacked دستی و ثبت/لغو ثبت opt-in میزبان در HKCU اضافه شده؛ installer بومی، ارتقای خودکار و حذف فایل‌های نصب هنوز وجود ندارند. |
| زمان‌بندی | NOT_IMPLEMENTED | برنامه‌ریز محلی و جلوگیری از هم‌پوشانی Job لازم است. |
| QA | PARTIAL | آزمون‌های JS شامل Native client و Chromium E2E ساختگی؛ Go protocol، Chrome واقعی و recovery Windows باید اجرا/تأیید شوند. |
| ساخت Windows | BLOCKED (local) | Go در محیط محلی موجود نبود؛ Windows CI باید EXE را build و smoke-test کند. |
| امنیت و امضا | PARTIAL | محدودسازی origin و توقف در ابهام؛ ممیزی کامل و Authenticode certificate موجود نیست. |
| CI/CD | PARTIAL | workflowهای CI، browser، Windows، security و release روی v0.4.0 موفق بوده‌اند؛ CI تغییرهای این شاخه و آزمون‌های Go هنوز pending است. |
| مستندات | PARTIAL | مستندات current و status ایجاد شدند؛ باید با نتایج CI/release همگام شوند. |
| انتشار | VERIFIED (v0.4.0) | PRها، tag و Release `v0.4.0` prerelease موفق‌اند؛ این شاخهٔ توسعه هنوز انتشار جداگانه ندارد. |
| sync نهایی | VERIFIED (v0.4.0) | `main` محلی با `origin/main` همسان بود؛ تغییرهای جاری فقط روی شاخهٔ feature تا زمان PR قرار دارند. |

جزئیات قابل حسابرسی در [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) و [TEST_REPORT.md](TEST_REPORT.md) است.
