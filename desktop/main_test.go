package main

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestCopyExecutableUsesContentAddressedNames(t *testing.T) {
	directory := t.TempDir()
	source := filepath.Join(t.TempDir(), "source.exe")
	if err := os.WriteFile(source, []byte("host build one"), 0600); err != nil {
		t.Fatal(err)
	}
	first, err := copyExecutable(source, directory)
	if err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(first)
	if err != nil || !bytes.Equal(data, []byte("host build one")) {
		t.Fatalf("copied executable = %q, err=%v", data, err)
	}
	second, err := copyExecutable(source, directory)
	if err != nil || second != first {
		t.Fatalf("same executable did not reuse its path: %q, %v", second, err)
	}
	if err := os.WriteFile(source, []byte("host build two"), 0600); err != nil {
		t.Fatal(err)
	}
	third, err := copyExecutable(source, directory)
	if err != nil {
		t.Fatal(err)
	}
	if third == first {
		t.Fatal("new executable content reused an older host path")
	}
	if _, err := os.Stat(first); err != nil {
		t.Fatalf("older host version was removed: %v", err)
	}
}

func TestNativeHostRegistrationRejectsMalformedExtensionID(t *testing.T) {
	if _, err := registerNativeHost("not-a-chrome-extension-id"); err == nil {
		t.Fatal("accepted malformed extension ID")
	}
}

func TestWriteAtomicFileReplacesManifestWithoutPartialContent(t *testing.T) {
	path := filepath.Join(t.TempDir(), "com.autoyar.native.json")
	if err := writeAtomicFile(path, []byte("old"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := writeAtomicFile(path, []byte("new manifest"), 0600); err != nil {
		t.Fatalf("replace manifest: %v", err)
	}
	data, err := os.ReadFile(path)
	if err != nil || !bytes.Equal(data, []byte("new manifest")) {
		t.Fatalf("manifest after replacement = %q, err=%v", data, err)
	}
}

func TestRegisteredStudioURLRequiresOneValidExtensionOrigin(t *testing.T) {
	manifestPath := filepath.Join(t.TempDir(), "host.json")
	manifest := registeredHostManifest{
		Name:           "com.autoyar.native",
		Description:    "test",
		Path:           filepath.Join(t.TempDir(), "autoyar-native-host-test.exe"),
		Type:           "stdio",
		AllowedOrigins: []string{"chrome-extension://abcdefghijklmnopabcdefghijklmnop/"},
	}
	if err := os.WriteFile(manifest.Path, []byte("host"), 0600); err != nil {
		t.Fatal(err)
	}
	data, err := json.Marshal(manifest)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(manifestPath, data, 0600); err != nil {
		t.Fatal(err)
	}
	url, err := studioURLFromManifest(manifestPath)
	if err != nil || url != "chrome-extension://abcdefghijklmnopabcdefghijklmnop/studio.html" {
		t.Fatalf("Studio URL = %q, err=%v", url, err)
	}
	manifest.AllowedOrigins = []string{"chrome-extension://invalid/"}
	data, _ = json.Marshal(manifest)
	if err := os.WriteFile(manifestPath, data, 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := studioURLFromManifest(manifestPath); err == nil {
		t.Fatal("accepted an invalid extension origin")
	}
}
