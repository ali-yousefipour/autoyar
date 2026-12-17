# قرارداد Workflow

## نسخهٔ ۲

workflow یک JSON object با `version: 2`، `name`، map تب‌ها و آرایهٔ `steps` است. مقدار هر تب یک origin دقیق HTTP(S) بدون مسیر است.

```json
{
  "version": 2,
  "name": "آزمون ساختگی",
  "tabs": { "source": "http://localhost:8765" },
  "steps": [
    { "kind": "wait", "tab": "source", "condition": { "selector": "#ready", "state": "visible" } }
  ]
}
```

متغیر literal یا reference به شکل `{"var":"code"}` است. برای داده‌های هویتی از literal استفاده نکنید.

## بلوک‌ها و محدودیت‌ها

- `wait`, `assert`: شرط `visible`, `enabled`, `hidden`, `textEquals`, `valueEquals`, `checkedEquals` (فقط boolean)، `imageReady` یا `imageMissing`.
- `click`: selector و `post` اجباری؛ اگر postcondition پیش از click برقرار باشد، عملیات رد می‌شود.
- `fill`: مقدار literal/reference؛ پس از fill مقدار همان عنصر بررسی می‌شود مگر شرط post اختصاصی داده شود.
- `select`: مقدار literal/reference برای یک `<select>` تک‌گزینه‌ای؛ گزینه باید یکتا و فعال باشد. مقدار پس از انتخاب کنترل می‌شود.
- `check`: مقدار boolean literal/reference برای `<input type="checkbox">`؛ اگر وضعیت از قبل درست باشد تغییری ایجاد نمی‌شود و همان وضعیت کنترل می‌شود.
- `extract`, `extractList`: متن/مقدار DOM؛ لیست حداکثر ۵۰۰۰ عضو.
- `if`: مقایسهٔ متغیر با literal/reference و دو آرایهٔ then/else.
- `foreach`: آرایه با حداکثر ۵۰۰۰ عضو؛ سقف کلی پیش‌فرض ۱۰٬۰۰۰ عملیات.
- `captureImage`: تصویر PNG/JPEG همان origin، حداکثر ۵ MiB، در حافظه.
- `uploadImage`: input[type=file] یکتا و postcondition اجباری.
- `saveImage`: ذخیرهٔ اختیاری در Downloads؛ حذف خودکار فایل ارائه نشده است.

هر timeout بین ۲۵۰ تا ۱۸۰٬۰۰۰ میلی‌ثانیه است. nesting حداکثر ۸ و تعداد step حداکثر ۵۰۰ است. selectorها CSS هستند؛ XPath، ARIA locator، fallback selector، shadow DOM و iframe در این نسخه کامل نیستند.

Recorder فقط نوع رویداد و selector را می‌فرستد؛ مقدار انتخاب‌شده یا وضعیت checkbox را نمی‌خواند. برای اجرای مراحل ثبت‌شده، مقدار `select` و boolean `check` را در ورودی متغیرها بدهید. `<select multiple>` و radio در این نسخه پشتیبانی نمی‌شوند.

## نسخهٔ ۱

پنل سازگاری برای workflowهای v1 شامل `version:1`, `origin` و مراحل `click`/`fill` است. مهاجرت خودکار آن‌ها به v2 وجود ندارد؛ پنل v1 را برای استفاده از این تعریف‌ها نگه دارید.
