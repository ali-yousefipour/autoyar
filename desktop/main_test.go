package main

import (
	"bytes"
	"encoding/json"
	"errors"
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

func TestNativeHostOperationJournalRoundTripsStates(t *testing.T) {
	base := t.TempDir()
	t.Setenv("APPDATA", base)
	t.Setenv("XDG_CONFIG_HOME", base)
	if err := os.Mkdir(filepath.Join(base, "AutoYar"), 0700); err != nil {
		t.Fatal(err)
	}

	cases := []struct {
		operation  string
		extension  string
		state      string
	}{
		{operation: "register", extension: "abcdefghijklmnopabcdefghijklmnop", state: "intent"},
		{operation: "register", extension: "abcdefghijklmnopabcdefghijklmnop", state: "uncertain"},
		{operation: "register", extension: "abcdefghijklmnopabcdefghijklmnop", state: "complete"},
		{operation: "register", extension: "abcdefghijklmnopabcdefghijklmnop", state: "failed"},
		{operation: "unregister", state: "intent"},
	}
	for _, testCase := range cases {
		if err := writeNativeHostOperation(testCase.operation, testCase.extension, testCase.state); err != nil {
			t.Fatalf("write %s/%s: %v", testCase.operation, testCase.state, err)
		}
		record, err := readNativeHostOperation()
		if err != nil {
			t.Fatalf("read %s/%s: %v", testCase.operation, testCase.state, err)
		}
		if record.Operation != testCase.operation || record.ExtensionID != testCase.extension || record.State != testCase.state || record.UpdatedAt.IsZero() {
			t.Fatalf("read record = %+v, want %s/%s/%s", record, testCase.operation, testCase.extension, testCase.state)
		}
	}
}

func TestNativeHostOperationJournalDoesNotCreateDirectoryBeforeIntent(t *testing.T) {
	base := t.TempDir()
	t.Setenv("APPDATA", base)
	t.Setenv("XDG_CONFIG_HOME", base)
	if err := writeNativeHostOperation("register", "abcdefghijklmnopabcdefghijklmnop", "intent"); err == nil {
		t.Fatal("recorded an intent without an existing AutoYar data directory")
	}
	if _, err := os.Lstat(filepath.Join(base, "AutoYar")); !os.IsNotExist(err) {
		t.Fatalf("journal created a directory before intent: %v", err)
	}
}

func TestNativeHostOperationJournalRejectsInvalidRecords(t *testing.T) {
	base := t.TempDir()
	t.Setenv("APPDATA", base)
	t.Setenv("XDG_CONFIG_HOME", base)
	root := filepath.Join(base, "AutoYar")
	if err := os.Mkdir(root, 0700); err != nil {
		t.Fatal(err)
	}
	if err := writeNativeHostOperation("register", "invalid-extension-id", "intent"); err == nil {
		t.Fatal("accepted an invalid Chrome extension ID")
	}
	if err := writeNativeHostOperation("unregister", "abcdefghijklmnopabcdefghijklmnop", "intent"); err == nil {
		t.Fatal("accepted an extension ID for an unregister operation")
	}
	if err := writeNativeHostOperation("register", "abcdefghijklmnopabcdefghijklmnop", "pending"); err == nil {
		t.Fatal("accepted an invalid operation state")
	}
}

func TestSameNativeHostPathRequiresAbsoluteMatchingPaths(t *testing.T) {
	if !sameNativeHostPath(`C:\Users\Synthetic\AutoYar\host.json`, `c:\users\synthetic\autoyar\host.json`) {
		t.Fatal("path comparison did not normalize Windows casing")
	}
	if sameNativeHostPath(`C:\Users\Synthetic\AutoYar\host.json`, `C:\Users\Synthetic\Other\host.json`) {
		t.Fatal("path comparison accepted a different manifest")
	}
	if sameNativeHostPath(`relative\host.json`, `C:\Users\Synthetic\AutoYar\host.json`) {
		t.Fatal("path comparison accepted a relative registry value")
	}
}

func TestNativeHostOperationReconciliationRequiresVerifiedManifest(t *testing.T) {
	const extensionID = "abcdefghijklmnopabcdefghijklmnop"
	const expectedPath = `C:\Users\Synthetic\AutoYar\native-host\com.autoyar.native.json`
	cases := []struct {
		name         string
		record       nativeHostOperation
		registryPath string
		studioURL    string
		manifestErr  error
		want         string
	}{
		{
			name:         "register confirmed",
			record:       nativeHostOperation{Operation: "register", ExtensionID: extensionID},
			registryPath: expectedPath,
			studioURL:    "chrome-extension://" + extensionID + "/studio.html",
			want:         "complete",
		},
		{
			name:         "register targets another extension",
			record:       nativeHostOperation{Operation: "register", ExtensionID: extensionID},
			registryPath: expectedPath,
			studioURL:    "chrome-extension://bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/studio.html",
			want:         "uncertain",
		},
		{
			name:         "register manifest cannot be read",
			record:       nativeHostOperation{Operation: "register", ExtensionID: extensionID},
			registryPath: expectedPath,
			manifestErr:  errors.New("synthetic unreadable manifest"),
			want:         "uncertain",
		},
		{
			name:         "register points to a different manifest",
			record:       nativeHostOperation{Operation: "register", ExtensionID: extensionID},
			registryPath: `C:\Users\Synthetic\Other\host.json`,
			studioURL:    "chrome-extension://" + extensionID + "/studio.html",
			want:         "uncertain",
		},
		{
			name:         "unregister remains registered",
			record:       nativeHostOperation{Operation: "unregister"},
			registryPath: expectedPath,
			want:         "failed",
		},
		{
			name:         "unregister finds a different manifest",
			record:       nativeHostOperation{Operation: "unregister"},
			registryPath: `C:\Users\Synthetic\Other\host.json`,
			want:         "uncertain",
		},
	}
	for _, testCase := range cases {
		t.Run(testCase.name, func(t *testing.T) {
			got := nativeHostOperationStateForVerifiedRegistry(testCase.record, testCase.registryPath, expectedPath, testCase.studioURL, testCase.manifestErr)
			if got != testCase.want {
				t.Fatalf("operation state = %q, want %q", got, testCase.want)
			}
		})
	}
}
