# نقشهٔ راه و معیارها

| مرحله | وضعیت فعلی | معیار تکمیل |
|---|---|---|
| همسان‌سازی مخازن | VERIFIED | تغییرهای آرشیو و مستندات در PRهای ادغام‌شده ثبت شده‌اند؛ وضعیت مرجع انتشار در `REPOSITORY_SYNC.md` است. |
| بازیابی وضعیت توسعه | VERIFIED | وضعیت هر ماژول در `DEVELOPMENT_STATUS.md` ثبت شده است. |
| معماری | PARTIAL | پروتکل Native Host اکنون از runner افزونه جداست؛ سرویس Desktop GUI، صف durable و scheduler جدا هنوز وجود ندارند. |
| رابط Windows | NOT_IMPLEMENTED | برنامهٔ GUI بومی با workflow designer، صف و تنظیمات کاربر لازم است. |
| Native Messaging | PARTIAL | Host Go، framing نسخه‌دار، allowlist فرمان و extension origin، ثبت اختیاری HKCU و ورود/خروج کتابخانه پیاده شده‌اند؛ PR #6 در main ادغام شده و Go test/vet و Windows build موفق‌اند؛ نصب Chrome واقعی و کلید عمومی ثابت extension باقی است. |
| ضبط رویداد | PARTIAL | click/fill/select تک‌گزینه‌ای/checkbox چندتب ضبط می‌شود و مقدار کنترل‌ها حذف می‌ماند؛ keyboard، navigation، download/upload recording و fallback selectorها کامل نیستند. |
| Workflow editor | PARTIAL | Canvas افزونه برای بلوک‌های v2، از جمله select/check و مرجع boolean، ساخت و ویرایش فیلدها، شرط/حلقهٔ تودرتو، افزودن و جابه‌جایی Drag & Drop، کنترل بالا/پایین صفحه‌کلیدی، Undo/Redo تا ۱۰۰ تغییر و JSON پیشرفته پیاده و در E2E محلی Chromium بررسی شده است. تاریخچه فقط حافظه‌ای است؛ drag بین شاخه‌ها، GUI بومی و آزمون ماوس در Chrome نصب‌شده باقی است. |
| موتور اجرای event-driven | VERIFIED (synthetic) | آزمون DOM و E2E ساختگی موفق؛ مقصد واقعی یا Chrome نصب‌شده تأیید نشده است. |
| صف و recovery | PARTIAL | journal محدود؛ Durable Queue و resume پس از restart لازم است. |
| منابع داده و فایل | PARTIAL | ورودی CSV تک‌ستونه و PNG/JPEG ساختگی؛ XLSX، SHA-256 عمومی و cleanup لازم است. |
| سناریوی خطیار | BLOCKED | مجوز و محیط test واقعی، selectorهای تأییدشده و کنترل هویت لازم است. |
| نصب و upgrade | PARTIAL | Load unpacked دستی و ثبت/لغو ثبت opt-in میزبان در HKCU اضافه شده؛ installer بومی، ارتقای خودکار و حذف فایل‌های نصب هنوز وجود ندارند. |
| زمان‌بندی | NOT_IMPLEMENTED | برنامه‌ریز محلی و جلوگیری از هم‌پوشانی Job لازم است. |
| QA | PARTIAL | ۳۶ آزمون Node، ۳ سناریوی DOM، E2E محلی Chromium، بررسی syntax/manifest، hash همسان و secret scan موفق‌اند. چهار workflow PR #9 و push main نیز سبزند؛ Chrome/Registry واقعی و recovery پس از restart باقی است. |
| ساخت Windows | VERIFIED (CI) | Windows Build PR #6 ساخت Setup/Portable x64، استخراج smoke و تطبیق هش ۱۶ فایل embedded را گذراند؛ EXE unsigned است و Go محلی نصب نیست. |
| امنیت و امضا | PARTIAL | محدودسازی origin و توقف در ابهام؛ ممیزی کامل و Authenticode certificate موجود نیست. |
| CI/CD | VERIFIED (CI) | چهار workflow PR #9، PR #10 و push main روی `669ebf6f96f0f57a876df05b7fedd0a296eb81ed` موفق‌اند؛ artifactهای Windows و Chrome برای ۱۴ روز در Actions ذخیره شده‌اند. Release جدید `v0.5.0` در حال آماده‌سازی است؛ `v0.4.0` قدیمی باقی می‌ماند. |
| مستندات | PARTIAL | مستندات current و status ایجاد شدند؛ باید با نتایج CI/release همگام شوند. |
| انتشار | PARTIAL | tag و Release `v0.4.0` prerelease قدیمی‌اند؛ بستهٔ `v0.5.0` و workflow tag آن در شاخهٔ جاری آماده می‌شوند و تا اجرای Release workflow منتشرشده محسوب نمی‌شوند. |
| sync نهایی | VERIFIED | PR #10 با commit `669ebf6f96f0f57a876df05b7fedd0a296eb81ed` ادغام شد؛ main محلی و origin/main روی همین SHA همسان‌اند و چهار workflow push موفق شدند؛ شاخه‌های کاری حفظ شده‌اند. |

جزئیات قابل حسابرسی در [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) و [TEST_REPORT.md](TEST_REPORT.md) است.
