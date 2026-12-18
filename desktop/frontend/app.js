import {
  GetOverview,
  OpenChromeExtensions,
  OpenStudio,
  OpenExtensionFolder,
  RegisterNativeHost,
  UnregisterNativeHost
} from "./bindings/github.com/ali-yousefipour/autoyar/desktop/desktopservice.js";

const DesktopService = {
  GetOverview,
  OpenChromeExtensions,
  OpenStudio,
  OpenExtensionFolder,
  RegisterNativeHost,
  UnregisterNativeHost
};

const $ = (id) => document.getElementById(id);
const pageButtons = [...document.querySelectorAll("[data-page]")];
const pages = [...document.querySelectorAll(".page")];
let overview = null;

function announce(message, kind = "info") {
  const status = $("appStatus");
  status.textContent = message;
  status.dataset.kind = kind;
}

function setRow(id, label, good) {
  const node = $(id);
  node.textContent = label;
  node.dataset.state = good ? "ready" : "needs-action";
}

function setPage(name, moveFocus = true) {
  for (const page of pages) page.hidden = page.id !== `page-${name}`;
  for (const button of pageButtons) {
    if (button.dataset.page === name) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  if (moveFocus) $(`${name}Title`)?.focus();
}

function updateOverview(next, quiet = false) {
  overview = next;
  $("appVersion").textContent = `نسخهٔ ${next.version} · آزمایشی`;
  $("extensionPath").value = next.extensionDirectory;

  setRow("chromeStatus", next.chromeInstalled ? "یافت شد" : "یافت نشد", next.chromeInstalled);
  setRow("extensionStatus", next.extensionInstalled ? "نصب شده" : "نیاز به نصب", next.extensionInstalled);
  setRow("hostStatus", next.nativeHostRegistered ? "در Windows ثبت شده" : "ثبت نشده", next.nativeHostRegistered);
  setRow("libraryStatus", `${next.workflowCount} گردش‌کار محلی`, true);
	const operationState = next.nativeHostOperationState || "none";
	const operationNeedsReview = operationState === "intent" || operationState === "uncertain" || operationState === "conflict";

  const canOpenChrome = next.chromeInstalled;
  for (const id of ["openChromeExtensions", "setupOpenChrome", "helpOpenChrome"]) $(id).disabled = !canOpenChrome;
  $("openExtensionFolder").disabled = !next.extensionInstalled;
  $("helpOpenFolder").disabled = !next.extensionInstalled;
  $("openStudio").disabled = !next.chromeInstalled || !next.nativeHostRegistered;
  $("setupOpenStudio").disabled = !next.chromeInstalled || !next.nativeHostRegistered;
	$("registerHost").disabled = !next.chromeInstalled || !next.extensionInstalled || operationNeedsReview;
	$("unregisterHost").disabled = operationNeedsReview;
	$("confirmRemoveHost").disabled = operationNeedsReview || !next.nativeHostRegistered;
  $("unregisterHost").hidden = !next.nativeHostRegistered;
	if (operationNeedsReview || operationState === "failed") {
		$("registrationStatus").textContent = next.nativeHostOperationMessage || "وضعیت آخرین عملیات اتصال را بررسی کنید.";
	} else {
		$("registrationStatus").textContent = next.nativeHostRegistered
			? "میزبان ثبت شده است؛ برای کنترل زنده، Studio را باز کنید."
			: "میزبان ثبت نشده است؛ اتصال کتابخانه اختیاری است.";
	}

	if (operationState === "conflict") {
		$("nextActionTitle").textContent = "اتصال قبلی نیاز به بررسی دارد";
		$("nextActionCopy").textContent = next.nativeHostOperationMessage || "مقصد کلید Native Messaging را بررسی کنید.";
		if (!quiet) announce("کلید اتصال به manifest دیگری اشاره می‌کند؛ ثبت یا حذف را انجام ندهید.", "warning");
	} else if (next.nativeHostRegistered) {
    $("nextActionTitle").textContent = "Studio آمادهٔ بازشدن است";
    $("nextActionCopy").textContent = "ضبط و بازپخش را در Studio افزونه انجام دهید.";
    if (!quiet) announce("وضعیت برنامه به‌روز شد.");
  } else if (next.chromeInstalled) {
    $("nextActionTitle").textContent = "افزونه را در Chrome بارگذاری کنید";
    $("nextActionCopy").textContent = "پس از بارگذاری، روی آیکن AutoYar کلیک کنید تا Studio باز شود. برای کتابخانهٔ دسکتاپ، اتصال را جداگانه ثبت کنید.";
    if (!quiet) announce("Chrome پیدا شد؛ بارگذاری افزونه را ادامه دهید.");
  } else {
    $("nextActionTitle").textContent = "Chrome پیدا نشد";
    $("nextActionCopy").textContent = "Chrome را نصب کنید و سپس وضعیت برنامه را دوباره بررسی کنید.";
    if (!quiet) announce("Chrome پیدا نشد؛ پس از نصب دوباره بررسی کنید.", "warning");
  }
}

async function perform(button, action, successMessage) {
  if (!button || button.disabled) return;
  const original = button.textContent;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  button.textContent = button.dataset.busy || "در حال انجام…";
  try {
    await action();
    if (await refreshOverview(true)) announce(successMessage);
  } catch (error) {
		await refreshOverview(true);
		if (overview?.nativeHostOperationState === "uncertain" || overview?.nativeHostOperationState === "intent") {
			announce(overview.nativeHostOperationMessage || "نتیجهٔ اتصال روشن نیست؛ عملیات را تکرار نکنید و وضعیت Registry را بررسی کنید.", "warning");
		} else {
			announce(`${error?.message || "عملیات انجام نشد"} وضعیت Chrome و شناسهٔ افزونه را بررسی کنید.`, "error");
		}
  } finally {
    button.textContent = original;
    button.removeAttribute("aria-busy");
    if (overview) updateOverview(overview, true);
  }
}

async function refreshOverview(quiet = false) {
  try {
    updateOverview(await DesktopService.GetOverview(), quiet);
    return true;
  } catch (error) {
    announce(`وضعیت برنامه خوانده نشد: ${error?.message || "خطای نامشخص"} برنامه را دوباره باز کنید.`, "error");
    return false;
  }
}

for (const button of pageButtons) button.addEventListener("click", () => setPage(button.dataset.page));

for (const id of ["openChromeExtensions", "setupOpenChrome", "helpOpenChrome"]) {
  $(id).addEventListener("click", (event) => perform(event.currentTarget, () => DesktopService.OpenChromeExtensions(), "تنظیمات افزونه‌های Chrome باز شد."));
}
for (const id of ["openExtensionFolder", "helpOpenFolder"]) {
  $(id).addEventListener("click", (event) => perform(event.currentTarget, () => DesktopService.OpenExtensionFolder(), "پوشهٔ افزونه باز شد."));
}
$("openStudio").addEventListener("click", (event) => perform(event.currentTarget, () => DesktopService.OpenStudio(), "Studio در Chrome باز شد."));
$("setupOpenStudio").addEventListener("click", (event) => perform(event.currentTarget, () => DesktopService.OpenStudio(), "Studio در Chrome باز شد."));
$("refreshStatus").addEventListener("click", (event) => perform(event.currentTarget, async () => {}, "وضعیت برنامه به‌روز شد."));

$("registerHost").addEventListener("click", (event) => {
  const extensionID = $("extensionId").value.trim();
  if (!/^[a-p]{32}$/.test(extensionID)) {
    announce("شناسهٔ افزونه باید ۳۲ نویسه از a تا p باشد. آن را از کارت AutoYar در chrome://extensions کپی کنید.", "error");
    $("extensionId").focus();
    return;
  }
  perform(event.currentTarget, () => DesktopService.RegisterNativeHost(extensionID), "میزبان Native Messaging برای همین کاربر ثبت شد.");
});

$("unregisterHost").addEventListener("click", () => $("removeHostDialog").showModal());
$("cancelRemoveHost").addEventListener("click", () => $("removeHostDialog").close("cancel"));
$("confirmRemoveHost").addEventListener("click", (event) => {
  event.preventDefault();
  $("removeHostDialog").close("confirm");
  perform(event.currentTarget, () => DesktopService.UnregisterNativeHost(), "ثبت میزبان حذف شد؛ فایل‌های کتابخانه باقی ماندند.");
});

const storedTheme = localStorage.getItem("autoyar-theme");
if (storedTheme === "light" || storedTheme === "dark") document.documentElement.dataset.theme = storedTheme;
$("themeToggle").addEventListener("click", () => {
  const current = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("autoyar-theme", next);
  $("themeToggle").textContent = next === "dark" ? "حالت روشن" : "حالت تیره";
  $("themeToggle").setAttribute("aria-pressed", String(next === "dark"));
});

const initialDark = storedTheme ? storedTheme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
$("themeToggle").textContent = initialDark ? "حالت روشن" : "حالت تیره";
$("themeToggle").setAttribute("aria-pressed", String(initialDark));
refreshOverview();
