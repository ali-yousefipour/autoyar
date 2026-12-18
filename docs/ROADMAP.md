# نقشهٔ راه و معیارها

| مرحله | وضعیت فعلی | معیار تکمیل |
|---|---|---|
| همسان‌سازی مخازن | VERIFIED | تغییرهای آرشیو و مستندات در PRهای ادغام‌شده ثبت شده‌اند؛ وضعیت مرجع انتشار در `REPOSITORY_SYNC.md` است. |
| بازیابی وضعیت توسعه | VERIFIED | وضعیت هر ماژول در `DEVELOPMENT_STATUS.md` ثبت شده است. |
| معماری | PARTIAL | پروتکل Native Host از runner افزونه جداست؛ پل GUI فقط نصب/اتصال را هدایت می‌کند؛ صف durable و scheduler جدا هنوز وجود ندارند. |
| رابط Windows | PARTIAL | خانه، وضعیت اجزا، راهنمای نصب افزونه، ثبت اختیاری Native Host و عیب‌یابی در WebView2 ساخته شده‌اند؛ آزمون پل مرورگر ساختگی است و نمایش پنجره روی Windows هنوز تأیید نشده. workflow designer و صف در Desktop عمداً افزوده نمی‌شوند. |
| Native Messaging | PARTIAL | Host Go، framing نسخه‌دار، allowlist فرمان و extension origin، ثبت اختیاری HKCU و ورود/خروج کتابخانه پیاده شده‌اند؛ PR #6 در main ادغام شده و Go test/vet و Windows build موفق‌اند؛ نصب Chrome واقعی و کلید عمومی ثابت extension باقی است. |
| ضبط رویداد | PARTIAL | click/fill/select تک‌گزینه‌ای/checkbox چندتب ضبط می‌شود و مقدار کنترل‌ها حذف می‌ماند؛ keyboard، navigation، download/upload recording و fallback selectorها کامل نیستند. |
| Workflow editor | PARTIAL | Canvas افزونه برای بلوک‌های v2، از جمله select/check و مرجع boolean، ساخت و ویرایش فیلدها، شرط/حلقهٔ تودرتو، افزودن و جابه‌جایی Drag & Drop، کنترل بالا/پایین صفحه‌کلیدی، Undo/Redo تا ۱۰۰ تغییر و JSON پیشرفته پیاده و در E2E محلی Chromium بررسی شده است. تاریخچه فقط حافظه‌ای است؛ drag بین شاخه‌ها و آزمون ماوس در Chrome نصب‌شده باقی است. |
| موتور اجرای event-driven | VERIFIED (synthetic) | آزمون Node/DOM و E2E Chromium ساختگی موفق؛ اجرای v2 به Service Worker منتقل شد و E2E بستن Studio را بررسی می‌کند. مقصد واقعی، Chrome نصب‌شده و ادامه پس از توقف Service Worker تأیید نشده است. |
| صف و recovery | PARTIAL | journal/history فقط metadata دارد و یک اجرا را هنگام زنده‌بودن Service Worker دنبال می‌کند؛ صف چندکاری، SQLite و resume پس از restart لازم است. |
| منابع داده و فایل | PARTIAL | CSV تک‌ستونه و انتقال PNG/JPEG ساختگی با SHA-256 درون‌اجرا؛ XLSX، ورودی فایل محلی عمومی، cleanup و گزارش خروجی لازم است. |
| سناریوی خطیار | BLOCKED | مجوز و محیط test واقعی، selectorهای تأییدشده و کنترل هویت لازم است. |
| نصب و upgrade | PARTIAL | Load unpacked دستی و ثبت/لغو ثبت opt-in میزبان در HKCU اضافه شده؛ installer بومی، ارتقای خودکار و حذف فایل‌های نصب هنوز وجود ندارند. |
| زمان‌بندی | NOT_IMPLEMENTED | برنامه‌ریز محلی و جلوگیری از هم‌پوشانی Job لازم است. |
| QA | PARTIAL | ۴۱ آزمون Node، DOM، E2E محلی Chromium، syntax، mirror hash و secret scan موفق‌اند. PR #15 و push `main` چهار workflow سبز دارند؛ Chrome/Registry واقعی و recovery پس از restart باقی است. |
| ساخت Windows | VERIFIED (CI) | Release run `50185990364` و Windows Build در PR #15 و push `main` موفق شدند؛ Release `v0.5.0` unsigned است و Go محلی نصب نیست. |
| امنیت و امضا | PARTIAL | محدودسازی origin و توقف در ابهام؛ ممیزی کامل و Authenticode certificate موجود نیست. |
| CI/CD | VERIFIED (CI) | چهار workflow PR #15 و push `main` روی `2daa8a48c71ceab5d72b43e2228fa1fc694f4d32` موفق‌اند؛ Release workflow `50185990364` روی tag `v0.5.0` نیز موفق شد. Tag `v0.4.0` و Releaseهای موجود تغییر نکردند. |
| مستندات | VERIFIED / PARTIAL | نتایج CI، Release و checksumها در `TEST_REPORT.md` و `REPOSITORY_SYNC.md` ثبت شدند؛ مستندات محدودیت‌های قابلیت‌های ناقص را حفظ می‌کنند. |
| انتشار | VERIFIED / PARTIAL | Release [`v0.5.0`](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.5.0) به‌صورت prerelease منتشر و ۹ asset آن checksum-سنجی شد؛ محصول عملیاتی نیست. |
| sync نهایی | VERIFIED | پس از ادغام PR #11 و tag انتشار، main محلی و origin/main روی commit `7cc4fe8b6b564af1cbb9e4c1f0f22a958902956c` همسان و clean بودند؛ وضعیت sync مستندات در `REPOSITORY_SYNC.md` ثبت شده است. |

جزئیات قابل حسابرسی در [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) و [TEST_REPORT.md](TEST_REPORT.md) است.
