# گزارش آزمون AutoYar

## بازطراحی مسیر ضبط و بازپخش v0.6.2 — آزمون محلی

- `node --test tests/*.test.mjs`: ۴۱ موفق، ۰ ناموفق. `python tests/dom_test.py`: سه گروه سناریو موفق؛ شامل fill ایمیل/تاریخ و اسکرول هدف بیرون viewport در سندهای synthetic.
- `python tests/browser_test.py`: چهار گروه E2E موفق در Chromium همراه Playwright. ضبط پس از بستن Studio بازیابی شد، شمارش زنده و توقف بررسی شدند، مقدار email در workflow ثبت نشد، شرط ناقص کلیک دیده شد و پس از بازبینی فرم روی fixture بازپخش شد؛ ادامهٔ اجرا بعد از بستن Studio و راهنمای Desktop با پل ساختگی نیز موفق بود.
- `node scripts/secret-scan.mjs`: ۱۱۶ فایل بررسی شد، بدون match. ۲۰ فایل `extension/` و `desktop/extension/` از نظر SHA-256 برابرند.
- آزمون Go محلی اجرا نشد: `go` روی ماشین در PATH موجود نیست. PR CI، CI روی `main` و Release workflow با موفقیت `go test ./...`، `go vet ./...` و بسته‌بندی Windows را تأیید کردند.
- این نتایج از Chromium همراه Playwright و صفحه‌های `localhost` ساختگی‌اند؛ Chrome نصب‌شده، سایت واقعی، Registry و ثبت/اتصال Native Messaging آزمایش نشدند.

## انتشار آزمایشی v0.6.2

- PR #24 با squash در commit `2da6096e01829b253f2268350335ab344c3d7245` ادغام شد. checkهای PR موفق بودند: [CI](https://github.com/ali-yousefipour/autoyar/actions/runs/50318657221)، [Browser E2E](https://github.com/ali-yousefipour/autoyar/actions/runs/50318657292)، [Windows Build](https://github.com/ali-yousefipour/autoyar/actions/runs/50318657261) و [Security/CodeQL](https://github.com/ali-yousefipour/autoyar/actions/runs/50318657232). هر پنج check روی `main` نیز موفق شدند: [CI](https://github.com/ali-yousefipour/autoyar/actions/runs/50319198008)، [Browser E2E](https://github.com/ali-yousefipour/autoyar/actions/runs/50319198091)، [Windows Build](https://github.com/ali-yousefipour/autoyar/actions/runs/50319198102) و [Security/CodeQL](https://github.com/ali-yousefipour/autoyar/actions/runs/50319197992).
- [Release workflow run `50319715646`](https://github.com/ali-yousefipour/autoyar/actions/runs/50319715646) موفق شد: Node، secret scan، DOM، Chromium Playwright، Windows x64 build، Go tests/vet، smoke بسته‌های Setup/Portable و انتشار را اجرا کرد. [Release آزمایشی v0.6.2](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.6.2) دارای ۹ asset است؛ همهٔ محتوا با digest رسمی GitHub برابر است و هر هشت ورودی `SHA256SUMS.txt` با فایل مربوط تطبیق دارد. فایل‌های Windows unsigned هستند.
- Setup همان Release روی WebView2 واقعی با APPDATA/LOCALAPPDATA/TEMP جداگانه باز شد؛ خانه، راهنمای نصب، عیب‌یابی، تازه‌سازی read-only وضعیت و جابه‌جایی روشن/تیره و بازگشت پوسته بررسی شدند. UI یک تعارض ازپیش‌موجود Native Messaging را تشخیص داد و ثبت را غیرفعال نگه داشت؛ هیچ تغییر Registry یا تعامل با Chrome واقعی انجام نشد. این آزمون اتصال عملی افزونه یا ضبط/بازپخش در Chrome نصب‌شده محسوب نمی‌شود.

| Asset | بایت | SHA-256 |
|---|---:|---|
| `AutoYar-0.6.2-Chrome.zip` | 154600 | `e464bb3b9c9fbbc96d0604a245c1972219a369ad7aae9b6ede879ee6f180233d` |
| `AutoYar-0.6.2-Enterprise.zip` | 155855 | `9fcd2652cc92f1c989a29cc9c1214e321f682cf91daacc4be20f69ec73482425` |
| `AutoYar-0.6.2-Source.zip` | 549670 | `96b4fbddc242e0080e3fa00f7b91a3f749104104de7f1908140da54764122c18` |
| `AutoYar-0.6.2-TestReport.md` | 24406 | `057b6bbc063b21019f87b18e0495b5039462cd588044c35470c5eac3573f132c` |
| `AutoYar-Portable-0.6.2-x64.exe` | 10936832 | `0645cb2668663c3b557849f4ca9c69a10a34fb279abf352d9f698fe0f0429b1b` |
| `AutoYar-Portable-0.6.2-x64.zip` | 4571089 | `0a87d70c21e4790b11c724ee7c3a03359b8f9d9da0cd86e0cb64dc5c13d54fd7` |
| `AutoYar-Setup-0.6.2-x64.exe` | 10936832 | `0645cb2668663c3b557849f4ca9c69a10a34fb279abf352d9f698fe0f0429b1b` |
| `SBOM.json` | 668 | `39a5cc5bbbdddbe0761a830385b6e4af27a8829ea99c7cc1b251752cb8f9cc4a` |
| `SHA256SUMS.txt` | 735 | `3d8537b4d30fccdae63ed51980f6820bd2f27754389b27c43d9da726cfe32096` |

## اصلاح پل Windows v0.6.1 — انتشار آزمایشی

- باینری منتشرشدهٔ `v0.6.0` binding حل‌نشدهٔ `@wailsio/runtime` داشت؛ frontend خام WebView2 bundler یا npm runtime نداشت و `GetOverview` اجرا نمی‌شد. Build اکنون bindingها را با runtime داخلی تولید می‌کند و دو شرط build-time برای binding وضعیت و import runtime دارد.
- PR #20 در commit `a8301f7eba18a92ed1a10bf81be9c52c55b41022` چهار workflow موفق داشت: [CI](https://github.com/ali-yousefipour/autoyar/actions/runs/50297171015)، [Browser E2E](https://github.com/ali-yousefipour/autoyar/actions/runs/50297170938)، [Windows Build](https://github.com/ali-yousefipour/autoyar/actions/runs/50297170939) و [Security](https://github.com/ali-yousefipour/autoyar/actions/runs/50297170965). پس از ادغام، هر چهار workflow روی commit `4b92a7d70ca494cd58dedba4ba26419b192a048d` نیز موفق شدند: [CI](https://github.com/ali-yousefipour/autoyar/actions/runs/50297532429)، [Browser E2E](https://github.com/ali-yousefipour/autoyar/actions/runs/50297532491)، [Windows Build](https://github.com/ali-yousefipour/autoyar/actions/runs/50297532552) و [Security](https://github.com/ali-yousefipour/autoyar/actions/runs/50297532497).
- Setup بازسازی‌شده روی WebView2 واقعی با APPDATA/LOCALAPPDATA موقت باز شد. وضعیت اولیه، تازه‌سازی، رفت‌وآمد خانه/راه‌اندازی/راهنما و تغییر پوسته کار کرد. Chrome واقعی یا Registry تغییر داده نشد.
- [Release آزمایشی v0.6.1](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.6.1) در workflow run `50298057015` با ۹ asset منتشر شد. پس از انتشار، گزارش آزمون و `SHA256SUMS.txt` برای ثبت نتیجهٔ نهایی دوباره بارگذاری شدند. هر ۸ ورودی فهرست checksum با GitHub metadata تطبیق دارند؛ digest نهایی فایل‌ها کنار assetها در Release ثبت شده است.

## بازطراحی رابط v0.6.0 — اعتبارسنجی محلی و CI

- Studio افزونه به مسیر ضبط/بازبینی/بازپخش/وضعیت مرتب شد؛ برنامهٔ Windows راه‌اندازی/اتصال/عیب‌یابی را هدایت می‌کند. ضبط و بازپخش همچنان در افزونه‌اند و قابلیت عملیاتی تازه‌ای اضافه نشده است.
- `node --test tests/*.test.mjs`: ۴۱ موفق، ۰ ناموفق. `python tests/dom_test.py`: سه گروه سناریو موفق. `python tests/browser_test.py`: موفق در Chromium همراه Playwright؛ workflowهای افزونه و رابط Windows با پل ساختگی، صفحه‌ها و شناسه‌های synthetic را بررسی کرد.
- E2E فونت محلی را در هر دو رابط بارگذاری‌شده بررسی کرد. Studio در عرض‌های ۳۹۰ و ۴۴۰ پیکسل و برنامه در ۸۶۰ و ۱۱۸۰ پیکسل سرریز افقی نداشت. `scripts/build-windows.ps1` با PowerShell AST parse شد؛ هر ۲۰ فایل ریشهٔ `extension/` و `desktop/extension/` SHA-256 برابر دارند. دو نسخهٔ font asset نیز hash `4E3FA217D38FDAFC1FEA4414CEB58CA5E662CF0AB5FA735A8C8C20E8B42CAD92` دارند.
- همهٔ checkهای PR #17 روی head `f262ef4851bd51e0d2609638398086deea7b2b05` موفق شدند: [اجرای Windows Build](https://github.com/ali-yousefipour/autoyar/actions/runs/50219392372)، CI، Chromium E2E، secret scan و CodeQL. Windows CI روی Go 1.27.5، bindings و executable با GUI subsystem را ساخت؛ `go test ./...`، `go vet ./...`، Native Messaging stdio PING و استخراج آزمایشی Setup/Portable را اجرا کرد و SHA-256 فایل‌های تعبیه‌شده را سنجید. این اجرا پنجرهٔ WebView2 یا اتصال واقعی Chrome را باز نکرد.
- artifact موقت CI با نام `autoyar-windows-x64`، ۱۴٬۴۹۲٬۰۰۶ بایت و digest `sha256:04f665e75d15cb7419886e6a87122ffb30dd93cb5202677df34796b7dca1850a` است؛ [دریافت از اجرای PR](https://github.com/ali-yousefipour/autoyar/actions/runs/50219392372/artifacts/17191279199). این artifact موقت ۱۴روزه است، Release نیست. Go روی ماشین محلی نصب نیست؛ EXEها unsigned هستند و ثبت واقعی Registry، اتصال Chrome نصب‌شده و اجرای تعاملی WebView2 تأیید نشده‌اند.
- پس از ادغام PR #17 در `8d404ffd9fcb13c82ffe48bfb61be8a5ddd8cfec`، هر چهار workflow روی `main` موفق شدند: [CI](https://github.com/ali-yousefipour/autoyar/actions/runs/50261151949)، [Chromium E2E](https://github.com/ali-yousefipour/autoyar/actions/runs/50261152055)، [Windows Build](https://github.com/ali-yousefipour/autoyar/actions/runs/50261151852) و [Security](https://github.com/ali-yousefipour/autoyar/actions/runs/50261151830). Windows Build دوباره bindings، executable، Go tests/vet، pipe PING، استخراج Setup/Portable و تطبیق hash فایل‌های embedded را تأیید کرد.
- artifact موقت `main`، ۱۴٬۴۹۲٬۰۰۴ بایت، digest `sha256:36b14a50c822315f3a529d1555cafd8d42b7d5f003f83e4744efed7f591435bb` و انقضای ۲۰۲۷-۰۱-۰۱ دارد؛ [دریافت از اجرای main](https://github.com/ali-yousefipour/autoyar/actions/runs/50261151852/artifacts/17211047025). این artifact آزمایشی است، نه Release. Chrome نصب‌شده و پنجرهٔ WebView2 به‌صورت تعاملی آزموده نشده‌اند.
- tag `v0.6.0` به commit `526024eaefb82a4e83c539461c6de0079482159f` اشاره می‌کند. [Release workflow run `50262845557`](https://github.com/ali-yousefipour/autoyar/actions/runs/50262845557) با موفقیت Node، secret scan، DOM، Chromium Playwright و Windows build را اجرا کرد و [Release آزمایشی](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.6.0) را با ۹ asset منتشر کرد. همهٔ فایل‌ها دانلود شدند؛ digest هر ۹ فایل با GitHub metadata و ۸ ورودی `SHA256SUMS.txt` با فایل‌های مربوط تطبیق داشتند. checksum فایل فهرست: `385855595120443634e19624631da8817e23811793ab407b83c312c9f4a36d56`.
- checksumهای assetهای `v0.6.0`: `AutoYar-0.6.0-Chrome.zip` — `7b6b652ab3525c242a242334e320138e608cc7349438988e9939f9e8208b9dc9`; `AutoYar-0.6.0-Enterprise.zip` — `b70a12a96585b94e0e6995312cca03b4730c2d1b90e9f021424a2fbedd8982c3`; `AutoYar-0.6.0-Source.zip` — `a2d3fc0b6c47c53274d98e8739e4dfdefde601185ad78d6f979b73a8d3b79bc0`; `AutoYar-0.6.0-TestReport.md` — `621b451311d3cf52ff8d9a8fee6e1520f8aa551b2db801f9ab85e36d719fbbf9`; `AutoYar-Portable-0.6.0-x64.exe` و `AutoYar-Setup-0.6.0-x64.exe` — هر دو `f8c58025b0f24e3f44622fd8672ac62724121542cb06f80ed24e596477fc1e1a`; `AutoYar-Portable-0.6.0-x64.zip` — `df80e43b69c70ac014840dd511f7352a5aeaa56441cb6ab3ed39b615ea4e53d7`; `SBOM.json` — `573e9d00517dfe018a2d345c7b49c95503c481bc90f56710c4a8c37e4b7d5a69`.

## توسعهٔ پس از tag v0.5.0 — اجرای پس‌زمینه

- اجرای v2 از Studio به Service Worker منتقل شد. آزمون Chromium همراه Playwright با صفحهٔ synthetic تأیید کرد بستن Studio هنگام `wait` اجرای workflow را متوقف نمی‌کند و گزارش `completed` پس از بازکردن Studio دیده می‌شود.
- آزمون‌های worker دسترسی فرستنده، تطبیق origin/tab، جلوگیری از اجرای هم‌زمان، توقف و عدم ذخیرهٔ ورودی‌ها را بررسی می‌کنند.
- `node --test tests/*.test.mjs`: ۴۰ موفق، ۰ ناموفق. `python tests/dom_test.py`: سه گروه سناریو موفق. `python tests/browser_test.py`: موفق، شامل E2E بستن Studio.
- `node --check` برای JS/MJS افزونه، parse دو manifest، `git diff --check` و secret scan (۸۹ فایل): موفق. ۱۶ فایل `extension/` و `desktop/extension/` از نظر SHA-256 برابرند.
- این تغییر پس از tag `v0.5.0` انجام شده و در assetهای Release نیست. ورودی‌ها در حافظهٔ اجرای جاری می‌مانند و پس از restart ذخیره یا resume نمی‌شوند؛ Chrome واقعی و خطیار آزموده نشدند.
- PR #13 با squash در commit `94ba4f2cc5e2cd7e8de4b5533c8e774a46961736` ادغام شد. چهار workflow روی PR موفق شدند: CI `50192000691`، Browser E2E `50192000627`، Windows Build `50192000688` و Security `50192000587`. اجرای push روی `main` نیز موفق شد: CI `50192290386`، Browser E2E `50192290498`، Windows Build `50192290560` و Security `50192290474`.
- `v0.5.0` همچنان به commit `7cc4fe8b6b564af1cbb9e4c1f0f22a958902956c` اشاره دارد؛ این قابلیت در فایل‌های Release آن tag نیست.

## توسعهٔ پس از tag v0.5.0 — تمامیت تصویر

- runner v2 بایت‌های PNG/JPEG را در حافظه SHA-256 می‌کند، امضای فایل و اندازه را بررسی می‌کند و پیش از upload یا `saveImage` digest را دوباره می‌سنجد. تصویر و digest وارد journal نمی‌شوند.
- آزمون regression مقدار digest را با پیاده‌سازی مستقل Node مقایسه می‌کند و digest ناسازگار را پیش از upload رد می‌کند.
- `node --test tests/*.test.mjs`: ۴۱ موفق، ۰ ناموفق؛ `python tests/dom_test.py` و `python tests/browser_test.py` موفق‌اند. آزمون E2E انتقال تصویر از fixtureهای ساختگی استفاده می‌کند.
- syntax JS/MJS، `git diff --check`، secret scan (۸۹ فایل) و برابری SHA-256 شانزده فایل extension/desktop extension موفق‌اند.
- این کنترل تمامیت بایت‌های تصویر در همان اجراست؛ تطابق تصویر با هویت شخص یا رکورد را اثبات نمی‌کند و پشتیبانی فایل محلی/XLSX یا cleanup اضافه نمی‌کند.
- PR #15 با squash در commit `2daa8a48c71ceab5d72b43e2228fa1fc694f4d32` ادغام شد. چهار workflow روی PR موفق شدند: CI `50204638404`، Browser E2E `50204638389`، Windows Build `50204638361` و Security `50204638507`. اجرای push روی `main` نیز موفق شد: CI `50204926363`، Browser E2E `50204926340`، Windows Build `50204926392` و Security `50204926371`.
- tag `v0.5.0` همچنان به commit `7cc4fe8b6b564af1cbb9e4c1f0f22a958902956c` اشاره دارد؛ SHA-256 این تصویر و اجرای پس‌زمینه در دارایی‌های Release آن نیستند.

## انتشار آزمایشی v0.5.0 — ۲۰۲۶-۱۲-۱۸

- PR #11 با commit `bb06b5d56b35ff7a40543a05660fd90ee7f8bea7` ادغام شد؛ merge/tag commit برابر `7cc4fe8b6b564af1cbb9e4c1f0f22a958902956c` است. tag `v0.5.0` و Release prerelease به همین commit اشاره می‌کنند؛ tag قدیمی `v0.4.0` تغییر نکرد.
- CI PR `50185264136`، Browser E2E `50185264164`، Windows Build `50185264126` و Security `50185264006` موفق شدند. چهار workflow روی main نیز موفق شدند: `50185608121`, `50185608281`, `50185608055`, `50185608111`.
- Release workflow run `50185990364` موفق شد؛ verify شامل Node، secret scan، DOM و E2E Chromium بود. Windows job، Go tests/vet، ساخت x64، smoke استخراج Setup/Portable و تطبیق hash فایل‌های embedded را اجرا کرد. Go محلی نصب نیست؛ Chrome نصب‌شده و اجرای تعاملی EXE آزمایش نشدند.
- Artifact موقت Windows در PR: ۵٬۱۲۶٬۸۶۱ بایت، digest `sha256:93c4a55d8e5bc86a414be368ce919a833cb10b343a2a296582c75ea7b48cfe65`. Artifact main: ۵٬۱۲۶٬۹۲۷ بایت، digest `sha256:3f5c88c54b24f9ec1d9597177ce429c37093ccd55686b5469a92187ef7a22692`؛ هر دو artifactهای Actions هستند، نه assetهای Release.
- [Release v0.5.0](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.5.0) دارای ۹ asset است؛ همه در `dist/v0.5.0/` دریافت و checksumشان بررسی شد:
  - `AutoYar-0.5.0-Chrome.zip` — `9413ec76b4eedb04f9955059c7b9bbd250c384632a5bba762f6c612cb80f3d61`
  - `AutoYar-0.5.0-Enterprise.zip` — `76a0d20421a4f192af288c07e8a1693c7e19907d1df10978d0bf91b513f2794b`
  - `AutoYar-0.5.0-Source.zip` — `1c77562563064a1ecbaddcabba8ad0893a9df4cfa46b54b4bac2738dad0693a2`
  - `AutoYar-0.5.0-TestReport.md` — `00eeb62e41d96d4266bcd68afed9ceaf0ecd8a8bc25e3da41c154068737cab30`
  - `AutoYar-Setup-0.5.0-x64.exe` و `AutoYar-Portable-0.5.0-x64.exe` — هرکدام `417fb412d4305dd8addbdaa0f0cd9a85a10e651aab076a679ae35739146b52cf`
  - `AutoYar-Portable-0.5.0-x64.zip` — `a35946f066a2dd34969b62d2e982273922ba5c2c219779db1719d0e96ba0ad63`
  - `SBOM.json` — `9eb5fb1c05bf1f2815d3449227094e87ed074f7d0d486c8e44b4f6aa621fe9f6`
  - `SHA256SUMS.txt` — `4016191f601e716abf7362ef78821702f336af18e09a4a6b97ba122eed8af8f3`
- فایل‌های EXE unsigned هستند و Setup یک launcher کنسولی است؛ انتشار به‌معنی تکمیل GUI بومی، صف پایدار، scheduler، اتصال Chrome واقعی یا آزمون خطیار نیست.

## ضبط و بازپخش select و checkbox — شاخهٔ در حال بررسی

آزمون محلی Windows در ۲۰۲۶-۱۲-۱۸ با داده و صفحه‌های fixture ساختگی:

- `node --test tests/*.test.mjs`: ۳۶ موفق، ۰ ناموفق؛ شامل جداسازی مقدارهای ضبط‌شده، ارجاع boolean، رد نوع نامعتبر پیش از mutation و ثبت journal بدون مقدار ورودی.
- `python tests/dom_test.py`: موفق؛ select تک‌گزینه‌ای و checkbox، شرط `checkedEquals`، اجرای تکراری بدون event اضافی و رد option غیرفعال، select چندگزینه‌ای و مقدار boolean نامعتبر.
- `python tests/browser_test.py`: موفق در Chromium همراه Playwright؛ Canvas مرجع متغیر/boolean را ویرایش کرد، recorder فقط نوع و selector را ذخیره کرد و بازپخش واقعی select/check/fill و کلیک در دو صفحهٔ localhost ساختگی انجام شد.
- `node --check` برای فایل‌های JS/MJS افزونه و parse هر دو manifest: موفق؛ `git diff --check`: موفق.
- هر ۱۶ فایل `extension/` با `desktop/extension/` برابر SHA-256 هستند. Secret scan: ۸۷ فایل بررسی‌شده، بدون match.
- Go روی ماشین محلی نصب نیست؛ `go test`/`go vet` و ساخت Windows روی ماشین محلی اجرا نشدند. Windows Build در CI PR #9 اجرای Go، ساخت x64 و smoke بسته‌ها را با موفقیت انجام داد.
- هر چهار workflow روی PR #9 و head `90ec3f41f221f4d9ca35f0baff27c8a7f4af15b3` موفق شدند: CI `50181897036`، Browser E2E `50181896802`، Windows Build `50181896816`، Security `50181896878`.
- Artifact Windows آزمایشی run `50181896816`: ۵٬۱۲۴٬۳۲۴ بایت، digest `sha256:2ac4378ed4115aa267af9b3138e4a6fc1a77fbdc2fe0428dca65f26c485ab0f8`، انقضا ۲۰۲۶-۱۲-۳۱. این artifact release نیست.
- PR #9 در `f9951d01e62a26db59e60a2dca25338809556bb8` ادغام شد و main محلی با origin/main همگام است. چهار workflow روی push به commit ادغام موفق شدند: CI `50182863286`، Browser E2E `50182863322`، Windows Build `50182863396`، Security `50182863385`.
- Artifact Windows main run `50182863396`: ۵٬۱۲۴٬۹۹۳ بایت، digest `sha256:85754e1d2455e580735d5bf36f87a1bb83216cac4f8e9e3b1430081ec6dff1c2`، انقضا ۲۰۲۶-۱۲-۳۱. این artifact release نیست.
- PR #10 برای ثبت شواهد با `669ebf6f96f0f57a876df05b7fedd0a296eb81ed` ادغام شد؛ چهار workflow روی main موفق شدند: CI `50183678078`، Browser E2E `50183678145`، Windows Build `50183678118`، Security `50183678069`.
- Artifact Windows main run `50183678118`: ۵٬۱۲۵٬۳۲۳ بایت، digest `sha256:3d347a44df9082368b0c1679c43b3d0055b3c15225839047be897758d5537240`، انقضا ۲۰۲۶-۱۲-۳۱. این artifact release نیست.
- آزمون Chromium Playwright، Chrome نصب‌شده و تعامل واقعی ماوس را اثبات نمی‌کند.

## سابقهٔ Canvas و ادغام قبلی

آخرین آزمون محلی تغییرهای Canvas: ۲۰۲۶-۱۲-۱۸ روی Windows، Node.js 22.23.1، Python 3.14.6 و Chromium همراه Playwright 1.56.1.

## نتیجهٔ محلی

- node --test tests/*.test.mjs: ۳۳ موفق، ۰ ناموفق؛ شامل regression برای اعتبارسنجی دوبارهٔ literalها.
- python tests/dom_test.py: سه سناریوی موفق؛ تأخیر DOM، دریافت/بارگذاری تصویر ساختگی، لغو و رد selector مبهم.
- python tests/browser_test.py: موفق روی Chromium همراه Playwright. رویدادهای DataTransfer مصنوعی افزودن بلوک و reorder، Undo/Redo و تکمیل postcondition ضبط‌شده را بررسی کردند. انتقال تصویر بین دو origin ساختگی و ضبط بدون مقدار ورودی نیز موفق بود.
- harness برای جلوگیری از پنجرهٔ مجوز، دو origin ساختگی localhost را موقتاً از قبل مجاز کرد؛ تعامل UI مجوز اختیاری اندازه‌گیری نشد.
- node --check برای همهٔ فایل‌های JS/MJS افزونه و parse هر دو manifest: موفق.
- بررسی SHA-256 شانزده فایل extension در برابر desktop/extension: همه برابر.
- node scripts/secret-scan.mjs: ۸۷ فایل بررسی‌شده، بدون match.
- git diff --check: موفق.
- PR #7 ادغام شد در 5fbdf562cea981021daf7b5818b0149f2e04e9c0؛ چهار workflow روی head PR سبز شدند.
- CI run 22: https://github.com/ali-yousefipour/autoyar/actions/runs/50176120181
- Windows Build run 21: https://github.com/ali-yousefipour/autoyar/actions/runs/50176120308
- Browser E2E run 21: https://github.com/ali-yousefipour/autoyar/actions/runs/50176120343
- Security run 21: https://github.com/ali-yousefipour/autoyar/actions/runs/50176120243
- هر چهار workflow پس از merge روی main و SHA ادغام نیز موفق شدند.
- main CI run 23: https://github.com/ali-yousefipour/autoyar/actions/runs/50176489424
- main Windows Build run 22: https://github.com/ali-yousefipour/autoyar/actions/runs/50176489376
- main Browser E2E run 22: https://github.com/ali-yousefipour/autoyar/actions/runs/50176489357
- main Security run 22: https://github.com/ali-yousefipour/autoyar/actions/runs/50176489295
- PR #8 برای اصلاح ثبت sync مستندات در `5fc0cd481ccc33e4feb9dd6030968750f8a82979` ادغام شد و چهار workflow روی main موفق شدند: CI `50177537811`، Browser E2E `50177537844`، Windows Build `50177537849`، Security `50177537840`.
- Chromium همراه Playwright معادل Chrome نصب‌شده یا آزمون تعامل ماوس کاربر نیست.

در توسعه، اعتبارسنجی مجدد workflowهای دارای literal و پیش‌نویس recorder با postcondition ناقص شناسایی و اصلاح شدند. پیش‌نویس recorder تا تکمیل شرط، از مسیر اعتبارسنجی و اجرا عبور نمی‌کند.

## شواهد Native Messaging ادغام‌شده در main

PR #6 با squash در commit c1e566335791b4ea6864c6ee359b304283313b53 ادغام شد. چهار workflow روی head نهایی PR سبز شدند:

- CI run 20: https://github.com/ali-yousefipour/autoyar/actions/runs/50169589406
- Windows Build run 19: https://github.com/ali-yousefipour/autoyar/actions/runs/50169589580
- Browser E2E run 19: https://github.com/ali-yousefipour/autoyar/actions/runs/50169589411
- Security run 19: https://github.com/ali-yousefipour/autoyar/actions/runs/50169589675

Windows Build از Go 1.27.5، go test، go vet، ساخت x64 و smoke extraction بسته‌های Setup و Portable استفاده کرد و SHA-256 شانزده فایل extension را کنترل کرد. Artifact نه‌فایلی Windows برابر 5,073,979 بایت فشرده بود؛ digest برابر c5a774474d0aa4e0378f8994031621f6a4535b61dfd24c19b52bf50e374990c5 است. دانلود Artifact: https://github.com/ali-yousefipour/autoyar/actions/runs/50168887467/artifacts/17168524363

این CI، اجرای نصب‌کنندهٔ تعاملی، ثبت واقعی Registry، اتصال Chrome نصب‌شده یا امضای Authenticode را اثبات نمی‌کند. Go روی ماشین محلی نصب نیست.

## نسخهٔ منتشرشدهٔ قبلی

Release و tag نسخهٔ v0.4.0 prerelease پیش از ادغام Native Messaging ساخته شدند. نه asset و هشت checksum آن زمان دریافت و تأیید شدند؛ این release شامل Native Host ادغام‌شده یا Canvas جاری نیست و tag بازنویسی نشده است.

## بررسی‌های انجام‌نشده

- Chrome نصب‌شده، ثبت HKCU و اتصال Native Messaging در این محیط عملاً تأیید نشده‌اند.
- Canvas با رویدادهای synthetic مرورگر آزموده شد؛ آزمون دستی drag با ماوس در Chrome واقعی انجام نشده است.
- Windows launcher هنوز رابط GUI بومی ندارد؛ صف پایدار و recovery پس از راه‌اندازی مجدد، scheduler و XLSX پیاده نشده‌اند.
- سناریوی واقعی خطیار انجام نشده است؛ آزمون‌ها فقط از fixture و دادهٔ ساختگی استفاده می‌کنند.
- EXEهای قبلی unsigned هستند؛ گواهی Authenticode موجود نیست.

این گزارش وضعیت شاخه و محیط آزمون را تفکیک می‌کند و تأیید عملیاتی/production محسوب نمی‌شود.
