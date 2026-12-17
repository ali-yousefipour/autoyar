package nativehost

import (
	"bufio"
	"bytes"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"unicode/utf8"
)

const ProtocolVersion = 1
const MaxMessageBytes = 1 << 20
const hostManifestName = "com.autoyar.native.json"

var extensionIDPattern = regexp.MustCompile(`^[a-p]{32}$`)
var requestIDPattern = regexp.MustCompile(`^[A-Za-z0-9._:-]{1,128}$`)

type Request struct {
	ProtocolVersion int                        `json:"protocolVersion"`
	ID              string                     `json:"id"`
	Command         string                     `json:"command"`
	Payload         map[string]json.RawMessage `json:"payload"`
}

type Response struct {
	ProtocolVersion int            `json:"protocolVersion"`
	ID              string         `json:"id"`
	OK              bool           `json:"ok"`
	Result          any            `json:"result,omitempty"`
	Error           *ResponseError `json:"error,omitempty"`
}

type ResponseError struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

type hostManifest struct {
	Name           string   `json:"name"`
	Description    string   `json:"description"`
	Path           string   `json:"path"`
	Type           string   `json:"type"`
	AllowedOrigins []string `json:"allowed_origins"`
}

type commandError struct{ code, message string }

func (e *commandError) Error() string { return e.message }

func IsInvocation(args []string) bool {
	return len(args) == 1 && strings.HasPrefix(args[0], "chrome-extension://")
}

func IsExtensionID(value string) bool { return extensionIDPattern.MatchString(value) }

// Run serves the Chrome Native Messaging stream. Protocol bytes are written only
// to stdout; diagnostics are reserved for stderr so Chrome never sees log text.
func Run(args []string, input io.Reader, output io.Writer, stderr io.Writer, appVersion string) error {
	if !IsInvocation(args) {
		return errors.New("invalid native messaging invocation")
	}
	if _, err := ValidateExtensionOrigin(args, nil); err != nil {
		return err
	}
	requestedOrigin := args[0]
	executable, err := os.Executable()
	if err != nil {
		return fmt.Errorf("locate native host executable: %w", err)
	}
	manifest, err := readHostManifest(filepath.Join(filepath.Dir(executable), hostManifestName))
	if err != nil {
		return err
	}
	manifestPath, err := filepath.Abs(manifest.Path)
	executablePath, executableErr := filepath.Abs(executable)
	if err != nil || executableErr != nil || !strings.EqualFold(filepath.Clean(manifestPath), filepath.Clean(executablePath)) {
		return errors.New("native host manifest path does not match the running executable")
	}
	allowed := false
	for _, origin := range manifest.AllowedOrigins {
		if origin == requestedOrigin {
			allowed = true
			break
		}
	}
	if !allowed {
		return errors.New("extension origin is not allowed by the native host manifest")
	}
	store, err := NewStore()
	if err != nil {
		return err
	}
	return Serve(input, output, stderr, store, appVersion)
}

func ValidateExtensionOrigin(args, allowedOrigins []string) (string, error) {
	if !IsInvocation(args) {
		return "", errors.New("invalid native messaging invocation")
	}
	extensionID := strings.TrimSuffix(strings.TrimPrefix(args[0], "chrome-extension://"), "/")
	if !extensionIDPattern.MatchString(extensionID) || args[0] != "chrome-extension://"+extensionID+"/" {
		return "", errors.New("invalid Chrome extension origin")
	}
	if allowedOrigins != nil {
		for _, origin := range allowedOrigins {
			if origin == args[0] {
				return extensionID, nil
			}
		}
		return "", errors.New("extension origin is not allowlisted")
	}
	return extensionID, nil
}

func readHostManifest(path string) (hostManifest, error) {
	var manifest hostManifest
	data, err := os.ReadFile(path)
	if err != nil {
		return manifest, fmt.Errorf("read native host manifest: %w", err)
	}
	if len(data) > 64*1024 || !utf8.Valid(data) {
		return manifest, errors.New("invalid native host manifest size or encoding")
	}
	if err := json.Unmarshal(data, &manifest); err != nil {
		return manifest, fmt.Errorf("parse native host manifest: %w", err)
	}
	if manifest.Name != "com.autoyar.native" || manifest.Type != "stdio" || len(manifest.AllowedOrigins) != 1 {
		return manifest, errors.New("native host manifest is incomplete")
	}
	if _, err := ValidateExtensionOrigin([]string{manifest.AllowedOrigins[0]}, nil); err != nil {
		return manifest, errors.New("native host manifest has an invalid extension origin")
	}
	return manifest, nil
}

func Serve(input io.Reader, output io.Writer, stderr io.Writer, store *Store, appVersion string) error {
	reader := bufio.NewReader(input)
	for {
		frame, err := ReadFrame(reader)
		if errors.Is(err, io.EOF) {
			return nil
		}
		if err != nil {
			if stderr != nil {
				fmt.Fprintln(stderr, "native messaging frame:", err)
			}
			_ = WriteFrame(output, failure("", "invalid_frame", err.Error()))
			return err
		}
		request, err := decodeRequest(frame)
		if err != nil {
			id := ""
			if requestIDPattern.MatchString(request.ID) {
				id = request.ID
			}
			response := failure(id, "invalid_request", err.Error())
			if writeErr := WriteFrame(output, response); writeErr != nil {
				return writeErr
			}
			continue
		}
		response := dispatch(request, store, appVersion)
		if err := WriteFrame(output, response); err != nil {
			return err
		}
	}
}

var errBadRequestID = errors.New("invalid request id")

func decodeRequest(frame []byte) (Request, error) {
	var request Request
	if !utf8.Valid(frame) {
		return request, errors.New("message is not valid UTF-8")
	}
	decoder := json.NewDecoder(bytes.NewReader(frame))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&request); err != nil {
		return request, fmt.Errorf("invalid JSON request: %w", err)
	}
	if err := decoder.Decode(new(any)); !errors.Is(err, io.EOF) {
		return request, errors.New("request has trailing JSON data")
	}
	if !requestIDPattern.MatchString(request.ID) {
		return request, errBadRequestID
	}
	if request.ProtocolVersion != ProtocolVersion {
		return request, fmt.Errorf("unsupported protocol version %d", request.ProtocolVersion)
	}
	if request.Command == "" || len(request.Command) > 64 {
		return request, errors.New("command is required")
	}
	if request.Payload == nil {
		request.Payload = make(map[string]json.RawMessage)
	}
	return request, nil
}

func dispatch(request Request, store *Store, appVersion string) Response {
	result, err := handle(request, store, appVersion)
	if err != nil {
		var known *commandError
		if errors.As(err, &known) {
			return failure(request.ID, known.code, known.message)
		}
		return failure(request.ID, "request_failed", err.Error())
	}
	return Response{ProtocolVersion: ProtocolVersion, ID: request.ID, OK: true, Result: result}
}

func handle(request Request, store *Store, appVersion string) (any, error) {
	switch request.Command {
	case "HELLO":
		return map[string]any{"protocolVersion": ProtocolVersion, "hostVersion": appVersion}, nil
	case "PING":
		return map[string]any{"pong": true}, nil
	case "GET_VERSION":
		return map[string]any{"version": appVersion, "protocolVersion": ProtocolVersion}, nil
	case "GET_STATUS":
		items, err := store.List()
		if err != nil {
			return nil, err
		}
		return map[string]any{"connected": true, "protocolVersion": ProtocolVersion, "workflowCount": len(items)}, nil
	case "LIST_WORKFLOWS":
		items, err := store.List()
		if err != nil {
			return nil, err
		}
		return map[string]any{"workflows": items}, nil
	case "IMPORT_WORKFLOW":
		if len(request.Payload) != 1 {
			return nil, &commandError{"invalid_payload", "IMPORT_WORKFLOW requires only a workflow field"}
		}
		raw, ok := request.Payload["workflow"]
		if !ok || len(raw) == 0 || len(raw) > 512*1024 {
			return nil, &commandError{"invalid_workflow", "workflow is missing or exceeds 512 KiB"}
		}
		item, err := store.Import(raw)
		if err != nil {
			return nil, &commandError{"invalid_workflow", err.Error()}
		}
		return item, nil
	case "EXPORT_WORKFLOW":
		if len(request.Payload) != 1 {
			return nil, &commandError{"invalid_payload", "EXPORT_WORKFLOW requires only an id field"}
		}
		var payload struct{ ID string `json:"id"` }
		if err := decodePayload(request.Payload, &payload); err != nil || !workflowIDPattern.MatchString(payload.ID) {
			return nil, &commandError{"invalid_id", "workflow id is invalid"}
		}
		workflow, err := store.Export(payload.ID)
		if err != nil {
			return nil, &commandError{"workflow_not_found", "workflow was not found"}
		}
		return map[string]any{"workflow": json.RawMessage(workflow)}, nil
	case "GET_DIAGNOSTICS":
		items, err := store.List()
		if err != nil {
			return nil, err
		}
		return map[string]any{"applicationVersion": appVersion, "protocolVersion": ProtocolVersion, "workflowCount": len(items), "storage": "user-config"}, nil
	default:
		return nil, &commandError{"unsupported_command", "command is not supported by this host"}
	}
}

func decodePayload(raw map[string]json.RawMessage, target any) error {
	data, err := json.Marshal(raw)
	if err != nil {
		return err
	}
	decoder := json.NewDecoder(bytes.NewReader(data))
	decoder.DisallowUnknownFields()
	return decoder.Decode(target)
}

func failure(id, code, message string) Response {
	return Response{ProtocolVersion: ProtocolVersion, ID: id, OK: false, Error: &ResponseError{Code: code, Message: message}}
}

func ReadFrame(reader io.Reader) ([]byte, error) {
	var header [4]byte
	n, err := io.ReadFull(reader, header[:])
	if errors.Is(err, io.EOF) && n == 0 {
		return nil, io.EOF
	}
	if err != nil {
		return nil, fmt.Errorf("truncated length prefix: %w", err)
	}
	length := binary.LittleEndian.Uint32(header[:])
	if length == 0 || length > MaxMessageBytes {
		return nil, fmt.Errorf("message length %d is outside allowed bounds", length)
	}
	frame := make([]byte, int(length))
	if _, err := io.ReadFull(reader, frame); err != nil {
		return nil, fmt.Errorf("truncated message body: %w", err)
	}
	return frame, nil
}

func WriteFrame(writer io.Writer, value any) error {
	body, err := json.Marshal(value)
	if err != nil {
		return err
	}
	if len(body) == 0 || len(body) > MaxMessageBytes {
		return fmt.Errorf("response size %d is outside allowed bounds", len(body))
	}
	var header [4]byte
	binary.LittleEndian.PutUint32(header[:], uint32(len(body)))
	if err := writeAll(writer, header[:]); err != nil {
		return err
	}
	return writeAll(writer, body)
}

func writeAll(writer io.Writer, data []byte) error {
	for len(data) > 0 {
		n, err := writer.Write(data)
		if err != nil {
			return err
		}
		if n == 0 {
			return io.ErrShortWrite
		}
		data = data[n:]
	}
	return nil
}
