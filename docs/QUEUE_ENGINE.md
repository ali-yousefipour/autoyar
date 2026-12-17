# صف و journal

## وضعیت فعلی

پیاده‌سازی حاضر صف مستقل ندارد. Studio یک lock محلی با Web Locks می‌گیرد و آخرین حالت اجرا را در `chrome.storage.local.studioJournal` می‌نویسد. تاریخچهٔ کوتاه شامل زمان، وضعیت و شمار عملیات است؛ ورودی، تصویر و مقدار متغیر در تاریخچه ذخیره نمی‌شوند.

برای عملیات تغییردهنده، intent پیش از درخواست DOM ثبت می‌شود. پس از postcondition، confirmed ثبت می‌شود. timeout یا قطع/لغو پس از ارسال باعث uncertain و توقف می‌شود. UI اجرای جدید از ابتدا را پس از تأیید دستی می‌پذیرد.

## محدودیت

- journal فقط آخرین اجرا را نگه می‌دارد؛ SQLite، چند Job، Dead Letter Queue و idempotency سراسری وجود ندارد.
- `chrome.storage.session` برای recorder، ذخیرهٔ بلندمدت نیست.
- پس از بسته‌شدن Chrome/Windows، resume خودکار و reconciliation با سامانهٔ مقصد وجود ندارد.
- `confirmed` به معنای موفقیت واقعی دیتابیس مقصد نیست؛ فقط postcondition مشاهده‌شدهٔ DOM است.
- retry خودکار عملیات تغییردهنده پیاده نشده است.

تا زمان ساخت repository پایدار و recovery واقعی، آن را Durable Queue معرفی نکنید.
