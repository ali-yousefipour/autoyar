package main

import (
	"embed"
	"fmt"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

const version = "0.4.0"
const extensionFolder = "extension-0.3.0"

// Keep this unpacked location stable during the v0.3 to v0.4 upgrade so the
// extension ID and its Chrome storage remain attached to the same directory.
//go:embed extension/*
var bundle embed.FS

func hasArg(want string) bool {
	for _, arg := range os.Args[1:] {
		if arg == want {
			return true
		}
	}
	return false
}

func deploy(destination string) (string, error) {
	err := fs.WalkDir(bundle, "extension", func(source string, entry fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		relative := strings.TrimPrefix(strings.TrimPrefix(source, "extension"), "/")
		target := filepath.Join(destination, relative)
		if entry.IsDir() {
			return os.MkdirAll(target, 0700)
		}
		content, err := bundle.ReadFile(source)
		if err != nil {
			return err
		}
		return os.WriteFile(target, content, 0600)
	})
	return destination, err
}

func install() (string, error) {
	base, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return deploy(filepath.Join(base, "AutoYar", extensionFolder))
}

func installPortable() (string, error) {
	executable, err := os.Executable()
	if err != nil {
		return "", err
	}
	return deploy(filepath.Join(filepath.Dir(executable), extensionFolder))
}

func chrome() string {
	for _, base := range []string{os.Getenv("PROGRAMFILES"), os.Getenv("PROGRAMFILES(X86)"), os.Getenv("LOCALAPPDATA")} {
		if base == "" {
			continue
		}
		candidate := filepath.Join(base, "Google", "Chrome", "Application", "chrome.exe")
		if _, err := os.Stat(candidate); err == nil {
			return candidate
		}
	}
	return ""
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		fmt.Println("Press Enter to close")
		fmt.Scanln()
		os.Exit(1)
	}
}

func run() error {
	portable := hasArg("--portable")
	var directory string
	var err error
	if portable {
		directory, err = installPortable()
	} else {
		directory, err = install()
	}
	if err != nil {
		return err
	}

	fmt.Printf("AutoYar %s (experimental console launcher)\nExtension installed to: %s\n", version, directory)
	if hasArg("--extract") {
		return nil
	}
	chromePath := chrome()
	if chromePath == "" {
		return fmt.Errorf("Google Chrome not found. Open chrome://extensions manually")
	}
	for {
		fmt.Println("\n1. Open Chrome extension installation\n2. Open workflow editor (offline)\n3. Open extension folder\n4. Exit")
		var choice string
		fmt.Scanln(&choice)
		switch choice {
		case "1":
			fmt.Println("Enable Developer mode, choose Load unpacked, select:", directory)
			if err := exec.Command(chromePath, "chrome://extensions").Start(); err != nil {
				return err
			}
		case "2":
			if err := exec.Command(chromePath, filepath.Join(directory, "desktop-editor.html")).Start(); err != nil {
				return err
			}
		case "3":
			if err := exec.Command("explorer.exe", directory).Start(); err != nil {
				return err
			}
		case "4":
			return nil
		default:
			fmt.Println("Choose 1-4")
		}
	}
}
