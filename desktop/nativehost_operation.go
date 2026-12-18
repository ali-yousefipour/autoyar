package main

import (
	"encoding/json"
	"errors"
	"os"
	"path"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/ali-yousefipour/autoyar/desktop/nativehost"
)

type nativeHostOperation struct {
	Operation   string    `json:"operation"`
	ExtensionID string    `json:"extensionId,omitempty"`
	State       string    `json:"state"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

var nativeHostOperationMu sync.Mutex

var errNativeHostNotRegistered = errors.New("Native Messaging host is not registered")
var errNativeHostRegistryConflict = errors.New("Chrome Native Messaging registry key points to a different manifest")

func nativeHostOperationPath() (string, error) {
	base, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	baseInfo, err := os.Lstat(base)
	if err != nil || !baseInfo.IsDir() || baseInfo.Mode()&os.ModeSymlink != 0 {
		return "", errors.New("user configuration path must be a real directory")
	}
	root := filepath.Join(base, "AutoYar")
	rootInfo, err := os.Lstat(root)
	if err != nil || !rootInfo.IsDir() || rootInfo.Mode()&os.ModeSymlink != 0 {
		return "", errors.New("AutoYar data directory must already exist before recording connection intent")
	}
	return filepath.Join(root, "native-host-operation.json"), nil
}

func writeNativeHostOperation(operation, extensionID, state string) error {
	if operation != "register" && operation != "unregister" {
		return errors.New("invalid Native Messaging operation")
	}
	if state != "intent" && state != "uncertain" && state != "complete" && state != "failed" {
		return errors.New("invalid Native Messaging operation state")
	}
	if operation == "register" && !nativehost.IsExtensionID(extensionID) {
		return errors.New("invalid Native Messaging extension ID")
	}
	if operation == "unregister" && extensionID != "" {
		return errors.New("unregister operation must not contain an extension ID")
	}
	path, err := nativeHostOperationPath()
	if err != nil {
		return err
	}
	record := nativeHostOperation{Operation: operation, ExtensionID: extensionID, State: state, UpdatedAt: time.Now().UTC()}
	data, err := json.Marshal(record)
	if err != nil {
		return err
	}
	return writeAtomicFile(path, append(data, '\n'), 0600)
}

func readNativeHostOperation() (nativeHostOperation, error) {
	path, err := nativeHostOperationPath()
	if err != nil {
		return nativeHostOperation{}, err
	}
	info, err := os.Lstat(path)
	if err != nil {
		return nativeHostOperation{}, err
	}
	if !info.Mode().IsRegular() || info.Mode()&os.ModeSymlink != 0 || info.Size() > 4096 {
		return nativeHostOperation{}, errors.New("Native Messaging operation record is not a regular file")
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return nativeHostOperation{}, err
	}
	var record nativeHostOperation
	if err := json.Unmarshal(data, &record); err != nil {
		return nativeHostOperation{}, err
	}
	if (record.Operation != "register" && record.Operation != "unregister") ||
		(record.State != "intent" && record.State != "uncertain" && record.State != "complete" && record.State != "failed") ||
		(record.Operation == "register" && !nativehost.IsExtensionID(record.ExtensionID)) ||
		(record.Operation == "unregister" && record.ExtensionID != "") ||
		record.UpdatedAt.IsZero() {
		return nativeHostOperation{}, errors.New("Native Messaging operation record is invalid")
	}
	return record, nil
}

func reconcileNativeHostOperation() (nativeHostOperation, string) {
	record, err := readNativeHostOperation()
	if errors.Is(err, os.ErrNotExist) {
		return nativeHostOperation{State: "none"}, "اتصال کتابخانهٔ دسکتاپ اختیاری است."
	}
	if err != nil {
		return nativeHostOperation{State: "uncertain"}, "وضعیت ثبت قبلی خوانده نشد؛ عملیات ثبت یا حذف میزبان را تکرار نکنید."
	}
	if record.State != "intent" && record.State != "uncertain" {
		return record, nativeHostOperationMessage(record)
	}

	registryPath, err := nativeHostRegistryManifestPath()
	if errors.Is(err, errNativeHostNotRegistered) {
		if record.Operation == "register" {
			record.State = "failed"
		} else {
			record.State = "complete"
		}
		return persistReconciledNativeHostOperation(record)
	}
	if err != nil {
		return uncertainNativeHostOperation(record)
	}

	expectedPath, err := expectedNativeHostManifestPath()
	if err != nil {
		return uncertainNativeHostOperation(record)
	}
	studioURL := ""
	var manifestErr error
	if record.Operation == "register" {
		studioURL, manifestErr = studioURLFromManifest(expectedPath)
	}
	record.State = nativeHostOperationStateForVerifiedRegistry(record, registryPath, expectedPath, studioURL, manifestErr)
	return persistReconciledNativeHostOperation(record)
}

func nativeHostOperationStateForVerifiedRegistry(record nativeHostOperation, registryPath, expectedPath, studioURL string, manifestErr error) string {
	if !sameNativeHostPath(registryPath, expectedPath) {
		return "uncertain"
	}
	if record.Operation == "unregister" {
		return "failed"
	}
	wantStudioURL := "chrome-extension://" + record.ExtensionID + "/studio.html"
	if manifestErr != nil || studioURL != wantStudioURL {
		return "uncertain"
	}
	return "complete"
}

func persistReconciledNativeHostOperation(record nativeHostOperation) (nativeHostOperation, string) {
	if err := writeNativeHostOperation(record.Operation, record.ExtensionID, record.State); err != nil {
		return nativeHostOperation{Operation: record.Operation, ExtensionID: record.ExtensionID, State: "uncertain"}, "نتیجهٔ ثبت بررسی شد، اما وضعیت آن ذخیره نشد؛ عملیات را تکرار نکنید و دوباره وضعیت را بررسی کنید."
	}
	return record, nativeHostOperationMessage(record)
}

func uncertainNativeHostOperation(record nativeHostOperation) (nativeHostOperation, string) {
	record.State = "uncertain"
	if err := writeNativeHostOperation(record.Operation, record.ExtensionID, record.State); err != nil {
		return record, "نتیجهٔ ثبت میزبان روشن نیست؛ عملیات را تکرار نکنید و وضعیت Registry را بررسی کنید."
	}
	return record, nativeHostOperationMessage(record)
}

func nativeHostOperationMessage(record nativeHostOperation) string {
	switch record.State {
	case "intent":
		return "درخواست اتصال هنوز در حال بررسی است؛ عملیات ثبت یا حذف را تکرار نکنید."
	case "uncertain":
		return "نتیجهٔ عملیات اتصال روشن نیست؛ ثبت یا حذف را تکرار نکنید و ابتدا Registry را بررسی کنید."
	case "failed":
		return "آخرین درخواست اتصال کامل نشد؛ وضعیت فعلی دوباره خوانده شده و تلاش تازه امن است."
	case "complete":
		if record.Operation == "unregister" {
			return "آخرین درخواست حذف اتصال تأیید شد."
		}
		return "آخرین درخواست ثبت اتصال تأیید شد."
	default:
		return "اتصال کتابخانهٔ دسکتاپ اختیاری است."
	}
}

func expectedNativeHostManifestPath() (string, error) {
	base, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(base, "AutoYar", "native-host", "com.autoyar.native.json"), nil
}

func validateNativeHostRegistryTarget(allowMissing bool) error {
	registryPath, err := nativeHostRegistryManifestPath()
	if errors.Is(err, errNativeHostNotRegistered) && allowMissing {
		return nil
	}
	if err != nil {
		return err
	}
	expectedPath, err := expectedNativeHostManifestPath()
	if err != nil {
		return err
	}
	if !sameNativeHostPath(registryPath, expectedPath) {
		return errNativeHostRegistryConflict
	}
	return nil
}

func sameNativeHostPath(actual, expected string) bool {
	actual, actualOK := cleanWindowsAbsolutePath(actual)
	expected, expectedOK := cleanWindowsAbsolutePath(expected)
	if !actualOK || !expectedOK {
		return false
	}
	return strings.EqualFold(actual, expected)
}

func cleanWindowsAbsolutePath(value string) (string, bool) {
	if value == "" || strings.ContainsRune(value, '\x00') {
		return "", false
	}
	value = strings.ReplaceAll(value, `\`, "/")
	if len(value) >= 3 && ((value[0] >= 'a' && value[0] <= 'z') || (value[0] >= 'A' && value[0] <= 'Z')) && value[1] == ':' && value[2] == '/' {
		cleaned := path.Clean(value[2:])
		if !strings.HasPrefix(cleaned, "/") {
			return "", false
		}
		return value[:2] + cleaned, true
	}
	if strings.HasPrefix(value, "//") {
		cleaned := path.Clean("/" + strings.TrimLeft(value, "/"))
		segments := strings.Split(strings.Trim(cleaned, "/"), "/")
		if len(segments) < 2 || segments[0] == "" || segments[1] == "" {
			return "", false
		}
		return "//" + strings.TrimPrefix(cleaned, "/"), true
	}
	return "", false
}
