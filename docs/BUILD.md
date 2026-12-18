# ساخت و اجرای آزمون‌ها

## افزونه

نیازی به npm package برای runtime نیست. Node.js 22+ برای آزمون‌ها لازم است:

```powershell
node --test tests/*.test.mjs
Get-ChildItem extension -File | Where-Object Extension -in '.js','.mjs' | ForEach-Object { node --check $_.FullName }
node -e "JSON.parse(require('fs').readFileSync('extension/manifest.json'))"
```

برای Chromium همراه Playwright:

```powershell
python -m pip install playwright
python -m playwright install chromium
python tests/dom_test.py
python tests/browser_test.py
```

`browser_test.py` به‌طور موقت extension را در profile جدا کپی می‌کند و دو origin localhost ساختگی را از پیش مجاز می‌کند. این manifest داخل بستهٔ release نیست.

## برنامهٔ Windows x64

فایل‌های `desktop/extension/` باید با `extension/` یکسان باشند. نسخهٔ Go در `desktop/go.mod` pin شده است. در PowerShell:

```powershell
./scripts/build-windows.ps1
```

اسکریپت ابتدا همسانی bundle تعبیه‌شده را بررسی می‌کند، Wails CLI نسخهٔ 3.1.0 و bindingهای Go→JavaScript را می‌سازد، سپس test/vet و GUI executable تولید می‌کند. یک smoke test با origin و پیام PING ساختگی کانال stdio Native Messaging را روی همان executable بررسی می‌کند؛ Registry واقعی تغییر نمی‌کند. Setup و Portable EXE نیز در `%APPDATA%` موقت استخراج و hash-check می‌شوند. CI کامپایل و DOM رابط را بررسی می‌کند، اما موفقیت build به‌تنهایی نمایش پنجرهٔ WebView2 یا اتصال Chrome واقعی را ثابت نمی‌کند.

## خروجی Release

Release workflow باید روی Windows x64 build و smoke-test کند، Chrome zip، portable bundle، source zip، بستهٔ ارزیابی سازمانی، test report، SBOM و SHA256 تولید کند و آن‌ها را در GitHub Release متصل کند. بستهٔ ارزیابی سازمانی CRX امضاشده یا نصب اجباری نیست. در حال حاضر این سند فرمان ساخت را ثبت می‌کند؛ فایل Release تا اجرای موفق workflow وجود ندارد.
