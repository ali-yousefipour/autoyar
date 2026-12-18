//go:build !windows

package main

import (
	"fmt"
	"os"
)

func runDesktopGUI() error {
	return fmt.Errorf("رابط گرافیکی AutoYar فقط برای Windows ساخته می‌شود")
}

func showStartupError(err error) {
	fmt.Fprintln(os.Stderr, err)
}
