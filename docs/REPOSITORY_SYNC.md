# گزارش همسان‌سازی مخازن

## وضعیت آغاز کار — ۲۰۲۶-۱۲-۱۷

- Workspace `F:\autoyar` خالی بود؛ فایل tracked یا تغییر محلی برای بازنویسی وجود نداشت.
- مخزن عمومی `ali-yousefipour/autoyar` روی `main` بود. HEAD اولیه: `bff4a40396158c92061332764d5ce52a8e17172d`؛ تاریخچه دو commit داشت.
- شاخهٔ Remote دیگری، tag یا Release پیدا نشد. PR باز یا بسته‌شده پیدا نشد.
- CI اولیه (`Extension CI`, run `50043287107`) موفق بود و Artifact `autoyar-extension` با اندازهٔ ۷٬۵۲۰ بایت و digest `sha256:a9a829bb2dca2e7df1ee477f128da3b4edb9f64eb2ace36050679aad686a37c1` داشت.
- GitHub App اجازهٔ خواندن اطلاعات مخزن و push را گزارش کرد؛ GitHub API برای branch protection پاسخ 403 داد، بنابراین وضعیت branch protection از این اتصال قابل تأیید نبود.
- در `C:\Users\Administrator\.codex\worktrees` و پوشه‌های بررسی‌شدهٔ `F:\GitHub` مخزن AutoYar دیگری پیدا نشد. `F:\GitHub` فقط checkoutهای khatyar و sodoryar داشت.
- checkout کلون‌شده روی `main` دقیقاً با `origin/main` برابر و clean بود؛ stash یا tag محلی نداشت. شاخهٔ نگهدارندهٔ baseline با نام `backup/autoyar-main-baseline-2026-12-17` ساخته شد.

## بسته‌های محلی پیدا‌شده

فایل‌های زیر فقط خوانده و هش شده‌اند؛ نسخه‌های اصلی در Downloads دست‌نخورده مانده‌اند:

| فایل | اندازه | SHA-256 |
|---|---:|---|
| `AutoYar-0.2.0-Chrome.zip` | 14,855 | `D0E55E1B2217CFBA1C8C2A58AC7BC70B549DF1C629A874B17AD3D89170A9B7A9` |
| `AutoYar-0.3.0-Chrome.zip` | 16,776 | `8FA904B6BC6ABAE864A3E158BA38582D3ADBE788B29591263942072352C96922` |
| `AutoYar-0.3.0-Source.zip` | 53,189 | `12B4E4AC9449AE9F4F21CBC306F61690861FF4ABBB4AFF971C6FA285708F8709` |
| `autoyar-extension.zip` | 7,520 | `A9A829BB2DCA2E7DF1EE477F128DA3B4EDB9F64EB2ACE36050679AAD686A37C1` |
| `autoyar-stage02.zip` | 14,855 | `977FD3AA4F2F08DDFC07FF5DEA4B609AF31CC119765765A192B987BB6529C6BA` |
| `AutoYar-Setup-0.3.0.exe` | 1,991,680 | `840BE6C5E0F8F84DF7C318B888290F9F71FCB630D81920F8566B5B62269AEC86` |

`AutoYar-0.3.0-Source.zip` فاقد تاریخچهٔ Git بود و شامل موتور workflow نسخهٔ ۲، ضبط چندتب، fixtureهای ساختگی، آزمون‌ها و راه‌انداز کنسولی Go بود. پوشه‌های `extension/` و `desktop/extension/` در آن آرشیو byte-for-byte یکسان بودند. فایل‌های معتبر به شاخهٔ Integration افزوده شدند؛ پنل v1 مخزن GitHub حفظ و هر دو مسیر ضبط در worker ادغام شدند.

## وضعیت پس از Integration

- شاخهٔ `integration/autoyar-repository-sync` با head `ea3c92f4a8aed46a6077d29915e9de921b57bba7` push شد. [PR #1](https://github.com/ali-yousefipour/autoyar/pull/1) پس از موفقیت چهار workflow در commit squash `06cdc124be34b0dc193a3a1542d08f6114768761` ادغام شد.
- پس از fetch، شاخهٔ محلی `main` با `origin/main` برابر و working tree clean بود. شاخهٔ baseline نگهداری شده است؛ شاخه‌های کاری حذف نشدند.
- Windows Build، Chromium E2E، CI و Security/CodeQL موفق‌اند. گزارش‌ها و artifact run در `docs/TEST_REPORT.md` لینک شده‌اند.
- tag آزمایشی `v0.4.0` به commit `7eb5148a8812810db6573a79f6f1b484e35e30b2` اشاره دارد. [Release](https://github.com/ali-yousefipour/autoyar/releases/tag/v0.4.0) با وضعیت prerelease و workflow [run #1](https://github.com/ali-yousefipour/autoyar/actions/runs/50158881649) موفق است.
- تمام ۹ asset در `F:\autoyar\dist` دریافت شدند. اندازه و digest هر فایل با GitHub برابر بود؛ هشت checksum داخل `SHA256SUMS.txt` نیز محلی تأیید شدند.
- Release عمداً unsigned و آزمایشی است. Native Messaging، GUI بومی، durable queue، scheduler و سناریوی خطیار production پیاده یا تأیید نشده‌اند.

## ادامهٔ توسعه — ۲۰۲۶-۱۲-۱۸

- شاخهٔ `feature/native-messaging-bridge` با commit `f6da8ac590ef9cd8d15e0c3b89f605f196d1d286` از `main` روی `c585b1d3b53b657315835c23b7c871a09f494e40` ساخته شد و به origin push شد.
- [PR #6](https://github.com/ali-yousefipour/autoyar/pull/6) برای Native Messaging نسخه‌دار و همگام‌سازی workflow کتابخانه با squash در c1e566335791b4ea6864c6ee359b304283313b53 ادغام شد؛ چهار workflow سبز بودند.
- Native Host همچنان به آزمون Chrome/Registry واقعی نیاز دارد؛ GUI، اجرای workflow از Desktop، صف پایدار و scheduler پیاده نشده‌اند. Release v0.4.0 تغییر نکرد.

## ادغام Canvas — ۲۰۲۶-۱۲-۱۸

- شاخهٔ feature/workflow-canvas با commit 3bd97cc065ea73089dfc5a2156e787696f063c9d و PR #7 ساخته شد.
- PR #7 پس از سبزشدن CI، Windows Build، Browser E2E و Security با squash ادغام شد؛ merge commit برابر 5fbdf562cea981021daf7b5818b0149f2e04e9c0 است.
- پس از fetch، main محلی و origin/main هر دو روی همین SHA بودند؛ اختلاف جلو/عقب صفر و working tree پاک بود.
- شانزده فایل extension و desktop/extension پس از تغییرات Canvas با SHA-256 برابر بررسی شدند.
- tag/release v0.4.0 عمداً دست‌نخورده ماند و Canvas را شامل نمی‌شود.
- چهار workflow push روی commit ادغام main موفق شدند؛ شناسهٔ runها در TEST_REPORT.md ثبت است.

## همگام‌سازی مستندات — ۲۰۲۶-۱۲-۱۸

- PR #8 اصلاح وضعیت sync و گزارش‌های release را با squash در commit `5fc0cd481ccc33e4feb9dd6030968750f8a82979` وارد main کرد.
- پس از fetch، شاخهٔ محلی و `origin/main` برابر بودند و اختلاف جلو/عقب صفر بود. چهار workflow روی این commit موفق شدند؛ runها در `TEST_REPORT.md` ثبت شده‌اند.
- شاخهٔ ضبط select و checkbox از main ساخته شد؛ PR #9 با squash در `f9951d01e62a26db59e60a2dca25338809556bb8` ادغام شد. پس از fetch، main محلی و `origin/main` برابر و clean هستند. چهار workflow روی PR و push commit ادغام سبز شدند؛ runها و Windows artifact در `TEST_REPORT.md` ثبت شده‌اند.
- PR #10 گزارش merge و artifact را به‌روز کرد و با squash در `669ebf6f96f0f57a876df05b7fedd0a296eb81ed` ادغام شد. main محلی و `origin/main` روی همین SHA هستند؛ چهار workflow روی push نیز سبز شدند.

## انتشار نسخهٔ ۰٫۵٫۰ — ۲۰۲۶-۱۲-۱۸

- PR #11 نسخه‌بندی و بستهٔ آزمایشی ۰٫۵٫۰ را با squash در `7cc4fe8b6b564af1cbb9e4c1f0f22a958902956c` ادغام کرد. هر چهار workflow روی PR و push main موفق شدند. Tag `v0.5.0` به همین commit اشاره می‌کند و Release workflow run `50185990364` نه asset را منتشر کرد؛ همهٔ checksumها با فایل‌های دانلودشده در `dist/v0.5.0` تطبیق داده شدند. Tag و Release `v0.4.0` تغییر نکردند.
