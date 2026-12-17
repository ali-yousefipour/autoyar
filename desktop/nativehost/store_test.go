package nativehost

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func testWorkflow(name, selector string) []byte {
	value := map[string]any{
		"version": 2,
		"name":    name,
		"tabs":    map[string]string{"page": "https://example.test"},
		"steps": []any{map[string]any{
			"kind": "wait", "tab": "page", "timeout": 1000,
			"condition": map[string]any{"selector": selector, "state": "visible"},
		}},
	}
	data, _ := json.Marshal(value)
	return data
}

func TestWorkflowStoreImportListExportAndReplace(t *testing.T) {
	store := &Store{directory: t.TempDir()}
	first, err := store.Import(testWorkflow("sample", "body"))
	if err != nil {
		t.Fatal(err)
	}
	if first.ID != workflowID("sample") || !workflowIDPattern.MatchString(first.ID) {
		t.Fatalf("unexpected workflow id: %q", first.ID)
	}
	second, err := store.Import(testWorkflow("sample", "main"))
	if err != nil {
		t.Fatalf("replace workflow: %v", err)
	}
	if second.ID != first.ID {
		t.Fatalf("replacement changed id: %q -> %q", first.ID, second.ID)
	}
	items, err := store.List()
	if err != nil || len(items) != 1 || items[0].Name != "sample" {
		t.Fatalf("list = %#v, err=%v", items, err)
	}
	data, err := store.Export(first.ID)
	if err != nil {
		t.Fatal(err)
	}
	name, err := validateWorkflow(data)
	if err != nil || name != "sample" || !strings.Contains(string(data), "main") {
		t.Fatalf("export = %s, name=%q, err=%v", data, name, err)
	}
	if _, err := store.Export("../outside"); err == nil {
		t.Fatal("accepted a path as a workflow id")
	}
}

func TestWorkflowValidationRejectsUnsafeOrUnsupportedDefinitions(t *testing.T) {
	cases := [][]byte{
		[]byte(`{"version":1,"name":"old","tabs":{"page":"https://example.test"},"steps":[{"kind":"wait"}]}`),
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test/path"},"steps":[{"kind":"wait","tab":"page","condition":{"selector":"body","state":"visible"}}]}`),
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test"},"steps":[{"kind":"runShell","tab":"page"}]}`),
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test"},"steps":[{"kind":"click","tab":"page","selector":"#go"}]}`),
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test:443"},"steps":[{"kind":"wait","tab":"page","condition":{"selector":"body","state":"visible"}}]}`),
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test/"},"steps":[{"kind":"wait","tab":"page","condition":{"selector":"body","state":"visible"}}]}`),
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test"},"steps":[{"kind":"fill","tab":"page","selector":"#name","value":1e400}]}`),
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test"},"steps":[{"kind":"fill","tab":"page","selector":"#name","value":null,"timeout":null}]}`),
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test"},"steps":[{"kind":"fill","tab":"page","selector":"#name"}]}`),
	}
	for index, raw := range cases {
		if _, err := validateWorkflow(raw); err == nil {
			t.Errorf("case %d unexpectedly passed validation", index+1)
		}
	}
	if _, err := validateWorkflow(append(testWorkflow("good", "body"), []byte(" {}")...)); err == nil {
		t.Fatal("accepted trailing JSON")
	}
}

func TestWorkflowValidationAcceptsNormalizedSelectAndCheckboxActions(t *testing.T) {
	raw := []byte(`{"version":2,"name":"controls","tabs":{"page":"https://example.test"},"steps":[{"kind":"select","tab":"page","selector":"#choice","value":{"literal":"north"}},{"kind":"check","tab":"page","selector":"#flag","checked":{"var":"enabled"}},{"kind":"wait","tab":"page","condition":{"selector":"#flag","state":"checkedEquals","value":{"literal":false}}}]}`)
	if name, err := validateWorkflow(raw); err != nil || name != "controls" {
		t.Fatalf("validateWorkflow = %q, err=%v", name, err)
	}
	for _, raw := range [][]byte{
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test"},"steps":[{"kind":"check","tab":"page","selector":"#flag","checked":{"literal":"true"}}]}`),
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test"},"steps":[{"kind":"wait","tab":"page","condition":{"selector":"#flag","state":"checkedEquals","value":1}}]}`),
		[]byte(`{"version":2,"name":"bad","tabs":{"page":"https://example.test"},"steps":[{"kind":"select","tab":"page","selector":"#choice","value":{"literal":"north","extra":true}}]}`),
	} {
		if _, err := validateWorkflow(raw); err == nil {
			t.Errorf("accepted malformed workflow: %s", raw)
		}
	}
}

func TestWorkflowStoreDoesNotFollowSymlinks(t *testing.T) {
	directory := t.TempDir()
	outside := filepath.Join(t.TempDir(), "outside.json")
	if err := os.WriteFile(outside, testWorkflow("outside", "body"), 0600); err != nil {
		t.Fatal(err)
	}
	linkID := workflowID("link")
	link := filepath.Join(directory, "workflow-"+linkID+".json")
	if err := os.Symlink(outside, link); err != nil {
		t.Skipf("symlink creation unavailable: %v", err)
	}
	if _, err := (&Store{directory: directory}).List(); err == nil {
		t.Fatal("accepted a symlinked workflow file")
	}
}
