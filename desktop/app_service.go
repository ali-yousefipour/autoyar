package main

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"

	"github.com/ali-yousefipour/autoyar/desktop/nativehost"
)

type DesktopOverview struct {
	Version                     string `json:"version"`
	ChromeInstalled             bool   `json:"chromeInstalled"`
	ExtensionInstalled          bool   `json:"extensionInstalled"`
	NativeHostRegistered        bool   `json:"nativeHostRegistered"`
	NativeHostOperationState    string `json:"nativeHostOperationState"`
	NativeHostOperationMessage  string `json:"nativeHostOperationMessage"`
	WorkflowCount               int    `json:"workflowCount"`
	ExtensionDirectory          string `json:"extensionDirectory"`
}

type DesktopService struct {
	extensionDirectory string
}

func (s *DesktopService) GetOverview() (DesktopOverview, error) {
	info, err := os.Lstat(filepath.Join(s.extensionDirectory, "manifest.json"))
	if err != nil || !info.Mode().IsRegular() || info.Mode()&os.ModeSymlink != 0 {
		return DesktopOverview{}, errors.New("فایل‌های افزونه نصب‌شده پیدا نشدند؛ برنامه را دوباره راه‌اندازی کنید")
	}

	store, err := nativehost.NewStore()
	if err != nil {
		return DesktopOverview{}, fmt.Errorf("کتابخانهٔ محلی در دسترس نیست: %w", err)
	}
	workflows, err := store.List()
	if err != nil {
		return DesktopOverview{}, fmt.Errorf("خواندن کتابخانهٔ محلی ناموفق بود: %w", err)
	}
	nativeHostOperationMu.Lock()
	operation, operationMessage := reconcileNativeHostOperation()
	if registryErr := validateNativeHostRegistryTarget(false); errors.Is(registryErr, errNativeHostRegistryConflict) && operation.State != "uncertain" {
		operation.State = "conflict"
		operationMessage = "کلید Native Messaging به manifest دیگری اشاره می‌کند؛ ثبت یا حذف نکنید تا مقصد کلید بررسی شود."
	}
	_, hostErr := registeredStudioURL()
	nativeHostOperationMu.Unlock()

	return DesktopOverview{
		Version:                    version,
		ChromeInstalled:            chrome() != "",
		ExtensionInstalled:         true,
		NativeHostRegistered:       hostErr == nil,
		NativeHostOperationState:   operation.State,
		NativeHostOperationMessage: operationMessage,
		WorkflowCount:              len(workflows),
		ExtensionDirectory:         s.extensionDirectory,
	}, nil
}

func (s *DesktopService) OpenChromeExtensions() error {
	chromePath := chrome()
	if chromePath == "" {
		return errors.New("Google Chrome پیدا نشد؛ پس از نصب Chrome دوباره تلاش کنید")
	}
	return exec.Command(chromePath, "chrome://extensions").Start()
}

func (s *DesktopService) OpenStudio() error {
	chromePath := chrome()
	if chromePath == "" {
		return errors.New("Google Chrome پیدا نشد؛ پس از نصب Chrome دوباره تلاش کنید")
	}
	nativeHostOperationMu.Lock()
	studioURL, err := registeredStudioURL()
	nativeHostOperationMu.Unlock()
	if err != nil {
		return errors.New("میزبان افزونه ثبت نشده است؛ ابتدا شناسهٔ افزونه را در بخش اتصال ثبت کنید")
	}
	return exec.Command(chromePath, studioURL).Start()
}

func (s *DesktopService) OpenExtensionFolder() error {
	if _, err := os.Stat(s.extensionDirectory); err != nil {
		return errors.New("پوشهٔ افزونه در دسترس نیست؛ برنامه را دوباره راه‌اندازی کنید")
	}
	return exec.Command("explorer.exe", s.extensionDirectory).Start()
}

func (s *DesktopService) RegisterNativeHost(extensionID string) error {
	if _, err := registerNativeHost(extensionID); err != nil {
		return fmt.Errorf("ثبت ارتباط Chrome ناموفق بود: %w", err)
	}
	return nil
}

func (s *DesktopService) UnregisterNativeHost() error {
	if err := unregisterNativeHost(); err != nil {
		return fmt.Errorf("حذف ثبت ارتباط Chrome ناموفق بود: %w", err)
	}
	return nil
}
