package main

import (
	"bytes"
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"

	"github.com/ali-yousefipour/autoyar/desktop/nativehost"
)

const version = "0.6.1"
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
	if nativehost.IsInvocation(os.Args[1:]) {
		if err := nativehost.Run(os.Args[1:], os.Stdin, os.Stdout, os.Stderr, version); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		return
	}
	if hasArg("--extract") || hasArg("--console") {
		if err := run(); err != nil {
			fmt.Fprintln(os.Stderr, err)
			fmt.Println("Press Enter to close")
			fmt.Scanln()
			os.Exit(1)
		}
		return
	}
	if err := runDesktopGUI(); err != nil {
		showStartupError(err)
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
		fmt.Println("\n1. Open Chrome extension installation\n2. Open workflow editor\n3. Open extension folder\n4. Exit\n5. Register Chrome Native Messaging host\n6. Unregister Chrome Native Messaging host")
		var choice string
		fmt.Scanln(&choice)
		switch choice {
		case "1":
			fmt.Println("Enable Developer mode, choose Load unpacked, select:", directory)
			if err := exec.Command(chromePath, "chrome://extensions").Start(); err != nil {
				return err
			}
		case "2":
			studioURL, err := registeredStudioURL()
			if err != nil {
				studioURL = filepath.Join(directory, "desktop-editor.html")
				fmt.Println("Opening the offline editor. Register the Native Messaging host to sync the desktop library.")
			}
			if err := exec.Command(chromePath, studioURL).Start(); err != nil {
				return err
			}
		case "3":
			if err := exec.Command("explorer.exe", directory).Start(); err != nil {
				return err
			}
		case "4":
			return nil
		case "5":
			if runtime.GOOS != "windows" {
				fmt.Println("Native host registration is available on Windows only")
				continue
			}
			fmt.Print("Paste the 32-character ID shown in chrome://extensions: ")
			var id string
			fmt.Scanln(&id)
			path, err := registerNativeHost(id)
			if err != nil {
				fmt.Println("Registration failed:", err)
			} else {
				fmt.Println("Native host registered for this Windows user:", path)
			}
		case "6":
			if runtime.GOOS != "windows" {
				fmt.Println("Native host registration is available on Windows only")
				continue
			}
			if err := unregisterNativeHost(); err != nil {
				fmt.Println("Unregistration failed:", err)
			} else {
				fmt.Println("Native host registration removed for this Windows user")
			}
		default:
			fmt.Println("Choose 1-6")
		}
	}
}

type registeredHostManifest struct {
	Name           string   `json:"name"`
	Description    string   `json:"description"`
	Path           string   `json:"path"`
	Type           string   `json:"type"`
	AllowedOrigins []string `json:"allowed_origins"`
}

func registerNativeHost(extensionID string) (string, error) {
	if !nativehost.IsExtensionID(extensionID) {
		return "", fmt.Errorf("extension ID must be exactly 32 lowercase letters from a to p")
	}
	if runtime.GOOS != "windows" {
		return "", fmt.Errorf("registry integration is only available on Windows")
	}
	nativeHostOperationMu.Lock()
	defer nativeHostOperationMu.Unlock()
	if record, _ := reconcileNativeHostOperation(); record.State == "intent" || record.State == "uncertain" {
		return "", fmt.Errorf("previous Native Messaging operation is uncertain; check its status before trying again")
	}
	if err := validateNativeHostRegistryTarget(true); err != nil {
		return "", fmt.Errorf("check existing Native Messaging registration before update: %w", err)
	}
	if err := writeNativeHostOperation("register", extensionID, "intent"); err != nil {
		return "", fmt.Errorf("record Native Messaging registration intent: %w", err)
	}
	preparationFailed := func(err error) (string, error) {
		if journalErr := writeNativeHostOperation("register", extensionID, "failed"); journalErr != nil {
			return "", fmt.Errorf("%w; record failed operation: %v", err, journalErr)
		}
		return "", err
	}
	base, err := os.UserConfigDir()
	if err != nil {
		return preparationFailed(err)
	}
	baseInfo, err := os.Lstat(base)
	if err != nil || !baseInfo.IsDir() || baseInfo.Mode()&os.ModeSymlink != 0 {
		return preparationFailed(fmt.Errorf("user configuration path must be a real directory"))
	}
	root := filepath.Join(base, "AutoYar")
	if err := ensureRealDirectory(root); err != nil {
		return preparationFailed(err)
	}
	directory := filepath.Join(root, "native-host")
	if err := ensureRealDirectory(directory); err != nil {
		return preparationFailed(err)
	}
	source, err := os.Executable()
	if err != nil {
		return preparationFailed(err)
	}
	destination, err := copyExecutable(source, directory)
	if err != nil {
		return preparationFailed(err)
	}
	manifestPath := filepath.Join(directory, "com.autoyar.native.json")
	manifest := registeredHostManifest{
		Name:           "com.autoyar.native",
		Description:    "AutoYar workflow library host",
		Path:           destination,
		Type:           "stdio",
		AllowedOrigins: []string{"chrome-extension://" + extensionID + "/"},
	}
	data, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		return preparationFailed(err)
	}
	if err := writeAtomicFile(manifestPath, append(data, '\n'), 0600); err != nil {
		return preparationFailed(err)
	}
	if err := validateNativeHostRegistryTarget(true); err != nil {
		if err == errNativeHostRegistryConflict {
			return preparationFailed(err)
		}
		_ = writeNativeHostOperation("register", extensionID, "uncertain")
		return "", fmt.Errorf("recheck Chrome registration before updating Registry: %w", err)
	}
	key := `HKCU\Software\Google\Chrome\NativeMessagingHosts\com.autoyar.native`
	command := exec.Command("reg.exe", "add", key, "/ve", "/t", "REG_SZ", "/d", manifestPath, "/f")
	if output, err := command.CombinedOutput(); err != nil {
		_ = writeNativeHostOperation("register", extensionID, "uncertain")
		return "", fmt.Errorf("register Chrome host: %w: %s", err, strings.TrimSpace(string(output)))
	}
	if err := writeNativeHostOperation("register", extensionID, "complete"); err != nil {
		return "", fmt.Errorf("Chrome registration succeeded but its status could not be saved: %w", err)
	}
	return manifestPath, nil
}

func registeredStudioURL() (string, error) {
	if runtime.GOOS != "windows" {
		return "", fmt.Errorf("Native Messaging registration is only available on Windows")
	}
	registryPath, err := nativeHostRegistryManifestPath()
	if err != nil {
		return "", fmt.Errorf("Native Messaging host is not registered: %w", err)
	}
	manifestPath, err := expectedNativeHostManifestPath()
	if err != nil {
		return "", err
	}
	if !sameNativeHostPath(registryPath, manifestPath) {
		return "", fmt.Errorf("Chrome Native Messaging points to a different manifest")
	}
	return studioURLFromManifest(manifestPath)
}

func studioURLFromManifest(manifestPath string) (string, error) {
	info, err := os.Lstat(manifestPath)
	if err != nil || !info.Mode().IsRegular() || info.Mode()&os.ModeSymlink != 0 || info.Size() > 64*1024 {
		return "", fmt.Errorf("native host manifest is not a regular file")
	}
	data, err := os.ReadFile(manifestPath)
	if err != nil {
		return "", err
	}
	var manifest registeredHostManifest
	if err := json.Unmarshal(data, &manifest); err != nil {
		return "", err
	}
	if manifest.Name != "com.autoyar.native" || manifest.Type != "stdio" || len(manifest.AllowedOrigins) != 1 {
		return "", fmt.Errorf("native host manifest is incomplete")
	}
	if !filepath.IsAbs(manifest.Path) || !strings.HasPrefix(filepath.Base(manifest.Path), "autoyar-native-host-") || filepath.Ext(manifest.Path) != ".exe" {
		return "", fmt.Errorf("native host executable path is invalid")
	}
	id, err := nativehost.ValidateExtensionOrigin(manifest.AllowedOrigins, nil)
	if err != nil {
		return "", err
	}
	executableInfo, err := os.Lstat(manifest.Path)
	if err != nil || !executableInfo.Mode().IsRegular() || executableInfo.Mode()&os.ModeSymlink != 0 {
		return "", fmt.Errorf("registered native host executable is missing")
	}
	return "chrome-extension://" + id + "/studio.html", nil
}

func ensureRealDirectory(path string) error {
	if err := os.Mkdir(path, 0700); err != nil && !os.IsExist(err) {
		return err
	}
	info, err := os.Lstat(path)
	if err != nil || !info.IsDir() || info.Mode()&os.ModeSymlink != 0 {
		return fmt.Errorf("path is not a regular directory: %s", path)
	}
	return nil
}

func writeAtomicFile(path string, content []byte, mode os.FileMode) error {
	temp, err := os.CreateTemp(filepath.Dir(path), ".autoyar-manifest-*.tmp")
	if err != nil {
		return err
	}
	tempName := temp.Name()
	defer os.Remove(tempName)
	if _, err := temp.Write(content); err != nil {
		temp.Close()
		return err
	}
	if err := temp.Sync(); err != nil {
		temp.Close()
		return err
	}
	if err := temp.Chmod(mode); err != nil {
		temp.Close()
		return err
	}
	if err := temp.Close(); err != nil {
		return err
	}
	return os.Rename(tempName, path)
}

func copyExecutable(source, directory string) (string, error) {
	content, err := os.ReadFile(source)
	if err != nil {
		return "", err
	}
	digest := sha256.Sum256(content)
	destination := filepath.Join(directory, "autoyar-native-host-"+hex.EncodeToString(digest[:8])+".exe")
	if existing, err := os.ReadFile(destination); err == nil {
		if bytes.Equal(existing, content) {
			return destination, nil
		}
		return "", fmt.Errorf("existing native host binary does not match its content hash")
	} else if !os.IsNotExist(err) {
		return "", err
	}
	temp, err := os.CreateTemp(directory, ".autoyar-host-*.tmp")
	if err != nil {
		return "", err
	}
	tempName := temp.Name()
	defer os.Remove(tempName)
	if _, err := temp.Write(content); err != nil {
		temp.Close()
		return "", err
	}
	if err := temp.Chmod(0700); err != nil {
		temp.Close()
		return "", err
	}
	if err := temp.Close(); err != nil {
		return "", err
	}
	if err := os.Rename(tempName, destination); err != nil {
		return "", err
	}
	return destination, nil
}

func unregisterNativeHost() error {
	if runtime.GOOS != "windows" {
		return fmt.Errorf("registry integration is only available on Windows")
	}
	nativeHostOperationMu.Lock()
	defer nativeHostOperationMu.Unlock()
	if record, _ := reconcileNativeHostOperation(); record.State == "intent" || record.State == "uncertain" {
		return fmt.Errorf("previous Native Messaging operation is uncertain; check its status before trying again")
	}
	if err := validateNativeHostRegistryTarget(false); err != nil {
		return fmt.Errorf("refuse to remove an unverified Native Messaging registration: %w", err)
	}
	if err := writeNativeHostOperation("unregister", "", "intent"); err != nil {
		return fmt.Errorf("record Native Messaging removal intent: %w", err)
	}
	if err := validateNativeHostRegistryTarget(false); err != nil {
		switch {
		case errors.Is(err, errNativeHostNotRegistered):
			if journalErr := writeNativeHostOperation("unregister", "", "complete"); journalErr != nil {
				return fmt.Errorf("registration is already absent but its status could not be saved: %w", journalErr)
			}
			return nil
		case err == errNativeHostRegistryConflict:
			_ = writeNativeHostOperation("unregister", "", "failed")
			return fmt.Errorf("refuse to remove a changed Native Messaging registration: %w", err)
		default:
			_ = writeNativeHostOperation("unregister", "", "uncertain")
			return fmt.Errorf("recheck Chrome registration before removal: %w", err)
		}
	}
	key := `HKCU\Software\Google\Chrome\NativeMessagingHosts\com.autoyar.native`
	command := exec.Command("reg.exe", "delete", key, "/f")
	if output, err := command.CombinedOutput(); err != nil {
		_ = writeNativeHostOperation("unregister", "", "uncertain")
		return fmt.Errorf("remove Chrome host registration: %w: %s", err, strings.TrimSpace(string(output)))
	}
	if err := writeNativeHostOperation("unregister", "", "complete"); err != nil {
		return fmt.Errorf("Chrome registration was removed but its status could not be saved: %w", err)
	}
	return nil
}
