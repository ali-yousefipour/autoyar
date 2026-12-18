//go:build windows

package main

import (
	"embed"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"

	"github.com/wailsapp/wails/v3/pkg/application"
)

//go:embed all:frontend
var frontendFiles embed.FS

func runDesktopGUI() error {
	executable, err := os.Executable()
	if err != nil {
		return fmt.Errorf("locate AutoYar executable: %w", err)
	}
	portable := hasArg("--portable") || strings.HasPrefix(strings.ToLower(filepath.Base(executable)), "autoyar-portable-")
	var directory string
	if portable {
		directory, err = installPortable()
	} else {
		directory, err = install()
	}
	if err != nil {
		return fmt.Errorf("install AutoYar extension: %w", err)
	}

	uiFiles, err := fsSub(frontendFiles, "frontend")
	if err != nil {
		return fmt.Errorf("open AutoYar interface assets: %w", err)
	}
	service := &DesktopService{extensionDirectory: directory}
	app := application.New(application.Options{
		Name:        "اتوماسیون‌یار",
		Description: "راه‌اندازی و اتصال افزونهٔ ضبط و بازپخش AutoYar",
		Services: []application.Service{
			application.NewService(service),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(uiFiles),
		},
	})
	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Name:            "main",
		Title:           "اتوماسیون‌یار",
		Width:           1180,
		Height:          800,
		MinWidth:        860,
		MinHeight:       620,
		InitialPosition: application.WindowCentered,
		BackgroundColour: application.NewRGB(248, 247, 241),
		URL:              "/index.html",
	})
	return app.Run()
}

func fsSub(files embed.FS, directory string) (fs.FS, error) {
	return fs.Sub(files, directory)
}

func showStartupError(err error) {
	message, messageErr := syscall.UTF16PtrFromString("اتوماسیون‌یار اجرا نشد:\n\n" + err.Error())
	title, titleErr := syscall.UTF16PtrFromString("اتوماسیون‌یار")
	if messageErr != nil || titleErr != nil {
		return
	}
	proc := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
	proc.Call(0, uintptr(unsafe.Pointer(message)), uintptr(unsafe.Pointer(title)), 0x10|0x1000)
}
