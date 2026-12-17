package nativehost

import (
	"bytes"
	"encoding/binary"
	"encoding/json"
	"errors"
	"io"
	"strings"
	"testing"
)

func frameForTest(t *testing.T, value any) []byte {
	t.Helper()
	var output bytes.Buffer
	if err := WriteFrame(&output, value); err != nil {
		t.Fatal(err)
	}
	return output.Bytes()
}

func TestReadWriteFrame(t *testing.T) {
	want := map[string]any{"command": "PING", "id": "test-1"}
	encoded := frameForTest(t, want)
	if got := binary.LittleEndian.Uint32(encoded[:4]); got != uint32(len(encoded)-4) {
		t.Fatalf("length prefix = %d, want %d", got, len(encoded)-4)
	}
	body, err := ReadFrame(bytes.NewReader(encoded))
	if err != nil {
		t.Fatal(err)
	}
	var actual map[string]any
	if err := json.Unmarshal(body, &actual); err != nil {
		t.Fatal(err)
	}
	if actual["command"] != want["command"] || actual["id"] != want["id"] {
		t.Fatalf("decoded message = %#v", actual)
	}
	if _, err := ReadFrame(bytes.NewReader(nil)); !errors.Is(err, io.EOF) {
		t.Fatalf("empty stream error = %v, want EOF", err)
	}
}

func TestReadFrameRejectsTruncationAndOutOfBounds(t *testing.T) {
	cases := map[string][]byte{
		"short header": {1, 2},
		"zero body":    {0, 0, 0, 0},
		"large body":   {1, 0, 16, 0}, // 1 MiB + 1
		"short body":   {4, 0, 0, 0, '{'},
	}
	for name, data := range cases {
		t.Run(name, func(t *testing.T) {
			if _, err := ReadFrame(bytes.NewReader(data)); err == nil {
				t.Fatal("expected framing error")
			}
		})
	}
}

func TestExtensionOriginAllowlist(t *testing.T) {
	valid := "chrome-extension://abcdefghijklmnopabcdefghijklmnop/"
	if id, err := ValidateExtensionOrigin([]string{valid}, []string{valid}); err != nil || id != "abcdefghijklmnopabcdefghijklmnop" {
		t.Fatalf("valid origin: id=%q err=%v", id, err)
	}
	for _, value := range []string{
		"chrome-extension://abcdefghijklmnopabcdefghijklmnop",
		"chrome-extension://abcdefghijklmnopabcdefghijklmnop/extra",
		"chrome-extension://zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz/",
	} {
		if _, err := ValidateExtensionOrigin([]string{value}, []string{valid}); err == nil {
			t.Errorf("accepted invalid origin %q", value)
		}
	}
	if _, err := ValidateExtensionOrigin([]string{valid}, []string{"chrome-extension://bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/"}); err == nil {
		t.Fatal("accepted an origin outside the allowlist")
	}
}

func TestServeCorrelatesResponsesAndKeepsStdoutProtocolOnly(t *testing.T) {
	store := &Store{directory: t.TempDir()}
	var input bytes.Buffer
	for _, request := range []Request{
		{ProtocolVersion: 1, ID: "hello", Command: "HELLO"},
		{ProtocolVersion: 1, ID: "ping", Command: "PING"},
		{ProtocolVersion: 1, ID: "unsupported", Command: "START_WORKFLOW"},
	} {
		input.Write(frameForTest(t, request))
	}
	var output, stderr bytes.Buffer
	if err := Serve(&input, &output, &stderr, store, "0.4.0"); err != nil {
		t.Fatal(err)
	}
	if stderr.Len() != 0 {
		t.Fatalf("valid protocol emitted diagnostics: %s", stderr.String())
	}
	reader := bytes.NewReader(output.Bytes())
	for _, id := range []string{"hello", "ping", "unsupported"} {
		body, err := ReadFrame(reader)
		if err != nil {
			t.Fatal(err)
		}
		var response Response
		if err := json.Unmarshal(body, &response); err != nil {
			t.Fatal(err)
		}
		if response.ID != id || response.ProtocolVersion != ProtocolVersion {
			t.Fatalf("response = %#v, want id %q and protocol %d", response, id, ProtocolVersion)
		}
		if id == "unsupported" && (response.OK || response.Error.Code != "unsupported_command") {
			t.Fatalf("unsupported command response = %#v", response)
		}
	}
	if _, err := ReadFrame(reader); !errors.Is(err, io.EOF) {
		t.Fatalf("extra protocol data: %v", err)
	}
}

func TestServeRepliesToInvalidJSON(t *testing.T) {
	var input bytes.Buffer
	body := []byte("not json")
	var length [4]byte
	binary.LittleEndian.PutUint32(length[:], uint32(len(body)))
	input.Write(length[:])
	input.Write(body)
	var output, stderr bytes.Buffer
	if err := Serve(&input, &output, &stderr, &Store{directory: t.TempDir()}, "test"); err != nil {
		t.Fatal(err)
	}
	responseBody, err := ReadFrame(&output)
	if err != nil {
		t.Fatal(err)
	}
	var response Response
	if err := json.Unmarshal(responseBody, &response); err != nil {
		t.Fatal(err)
	}
	if response.OK || response.Error.Code != "invalid_request" || !strings.Contains(response.Error.Message, "JSON") {
		t.Fatalf("invalid JSON response = %#v", response)
	}
}
