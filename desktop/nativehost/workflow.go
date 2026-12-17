package nativehost

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"unicode/utf16"
	"unicode/utf8"
)

var variableNamePattern = regexp.MustCompile(`^[A-Za-z][A-Za-z0-9_]{0,63}$`)
var workflowIDPattern = regexp.MustCompile(`^wf_[a-f0-9]{64}$`)

type WorkflowSummary struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	UpdatedAt string `json:"updatedAt"`
}

func validateWorkflow(raw []byte) (string, error) {
	if len(raw) == 0 || len(raw) > 512*1024 {
		return "", errors.New("workflow size is outside allowed bounds")
	}
	if !utf8.Valid(raw) {
		return "", errors.New("workflow is not valid UTF-8")
	}
	decoder := json.NewDecoder(bytes.NewReader(raw))
	decoder.UseNumber()
	var workflow map[string]any
	if err := decoder.Decode(&workflow); err != nil {
		return "", fmt.Errorf("workflow JSON: %w", err)
	}
	if workflow == nil {
		return "", errors.New("workflow must be an object")
	}
	if err := decoder.Decode(new(any)); !errors.Is(err, io.EOF) {
		return "", errors.New("workflow has trailing JSON data")
	}
	version, ok := workflow["version"].(json.Number)
	if !ok || version.String() != "2" {
		return "", errors.New("workflow version 2 required")
	}
	name, ok := workflow["name"].(string)
	if !ok || name == "" || len(utf16.Encode([]rune(name))) > 100 {
		return "", errors.New("workflow name must contain 1 to 100 characters")
	}
	tabs, ok := workflow["tabs"].(map[string]any)
	if !ok || len(tabs) == 0 || len(tabs) > 10 {
		return "", errors.New("workflow requires 1 to 10 tabs")
	}
	for alias, rawOrigin := range tabs {
		if !validVariableName(alias) {
			return "", fmt.Errorf("invalid tab alias %q", alias)
		}
		origin, ok := rawOrigin.(string)
		if !ok || !validExactOrigin(origin) {
			return "", fmt.Errorf("tab %q must use an exact HTTP(S) origin", alias)
		}
	}
	steps, ok := workflow["steps"].([]any)
	if !ok || len(steps) == 0 {
		return "", errors.New("workflow requires at least one step")
	}
	count := 0
	if err := validateSteps(steps, tabs, 0, &count); err != nil {
		return "", err
	}
	return name, nil
}

func validVariableName(name string) bool {
	return variableNamePattern.MatchString(name) && name != "__proto__" && name != "prototype" && name != "constructor"
}

func validExactOrigin(value string) bool {
	u, err := url.Parse(value)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" || u.User != nil || u.Opaque != "" || u.RawQuery != "" || u.Fragment != "" {
		return false
	}
	if u.Path != "" {
		return false
	}
	// Chrome and URL.origin canonicalize scheme and host; requiring the exact
	// origin string prevents paths, credentials, and alternate spellings.
	if u.Host != strings.ToLower(u.Host) || strings.HasSuffix(u.Host, ":") || strings.Contains(u.Host, "%") {
		return false
	}
	port := u.Port()
	if port != "" {
		n, err := strconv.Atoi(port)
		if err != nil || n < 1 || n > 65535 || strconv.Itoa(n) != port {
			return false
		}
		if (u.Scheme == "http" && n == 80) || (u.Scheme == "https" && n == 443) {
			return false
		}
	}
	for _, r := range u.Host {
		if r > 127 {
			return false
		}
	}
	canonical := u.Scheme + "://" + u.Host
	return value == canonical
}

func validateSteps(items []any, tabs map[string]any, depth int, count *int) error {
	if depth > 8 {
		return errors.New("workflow nesting exceeds 8 levels")
	}
	for index, raw := range items {
		step, ok := raw.(map[string]any)
		if !ok {
			return fmt.Errorf("step %d must be an object", index+1)
		}
		*count = *count + 1
		if *count > 500 {
			return errors.New("workflow exceeds 500 steps")
		}
		kind, _ := step["kind"].(string)
		if kind == "foreach" {
			if !validVariableField(step, "source") || !validVariableField(step, "item") {
				return fmt.Errorf("foreach step %d has invalid variable names", index+1)
			}
			children, ok := step["steps"].([]any)
			if !ok {
				return fmt.Errorf("foreach step %d requires steps", index+1)
			}
			if err := validateSteps(children, tabs, depth+1, count); err != nil {
				return err
			}
			continue
		}
		if kind == "if" {
			equals, exists := step["equals"]
			if !validVariableField(step, "left") || !exists || !validRef(equals) {
				return fmt.Errorf("if step %d has invalid comparison", index+1)
			}
			then, ok := step["then"].([]any)
			if !ok {
				return fmt.Errorf("if step %d requires then steps", index+1)
			}
			otherwise, ok := step["else"].([]any)
			if !ok && step["else"] == nil {
				otherwise = []any{}
				ok = true
			}
			if !ok {
				return fmt.Errorf("if step %d has invalid else steps", index+1)
			}
			if err := validateSteps(then, tabs, depth+1, count); err != nil {
				return err
			}
			if err := validateSteps(otherwise, tabs, depth+1, count); err != nil {
				return err
			}
			continue
		}
		alias, _ := step["tab"].(string)
		if _, ok := tabs[alias]; !ok || !validVariableName(alias) {
			return fmt.Errorf("step %d refers to an unknown tab", index+1)
		}
		if timeout, exists := step["timeout"]; exists && !validTimeout(timeout) {
			return fmt.Errorf("step %d has invalid timeout", index+1)
		}
		switch kind {
		case "wait", "assert":
			if !validCondition(step["condition"]) {
				return fmt.Errorf("step %d has invalid condition", index+1)
			}
		case "extract", "extractList":
			if !validStringField(step, "selector", 2048) || !validVariableField(step, "into") || !validField(step["field"]) {
				return fmt.Errorf("step %d has invalid extraction settings", index+1)
			}
		case "captureImage":
			if !validStringField(step, "selector", 2048) || !validVariableField(step, "into") {
				return fmt.Errorf("step %d has invalid image capture settings", index+1)
			}
		case "saveImage":
			if !validVariableField(step, "file") {
				return fmt.Errorf("step %d has invalid image file name", index+1)
			}
		case "uploadImage":
			if !validStringField(step, "selector", 2048) || !validVariableField(step, "file") || !validCondition(step["post"]) {
				return fmt.Errorf("step %d has invalid upload settings", index+1)
			}
		case "fill", "select":
			value, exists := step["value"]
			if !validStringField(step, "selector", 2048) || !exists || !validRef(value) || (step["post"] != nil && !validCondition(step["post"])) {
				return fmt.Errorf("step %d has invalid %s settings", index+1, kind)
			}
		case "check":
			checked, exists := step["checked"]
			if !validStringField(step, "selector", 2048) || !exists || !validBooleanRef(checked) || (step["post"] != nil && !validCondition(step["post"])) {
				return fmt.Errorf("step %d has invalid checkbox settings", index+1)
			}
		case "click":
			if !validStringField(step, "selector", 2048) || !validCondition(step["post"]) {
				return fmt.Errorf("step %d requires a unique selector and postcondition", index+1)
			}
		default:
			return fmt.Errorf("step %d uses unsupported action %q", index+1, kind)
		}
	}
	return nil
}

func validField(value any) bool { return value == nil || value == "text" || value == "value" }

func validTimeout(value any) bool {
	n, ok := value.(json.Number)
	if !ok {
		return false
	}
	integer, err := n.Int64()
	return err == nil && integer >= 250 && integer <= 180000
}

func validVariableField(step map[string]any, field string) bool {
	value, ok := step[field].(string)
	return ok && validVariableName(value)
}

func validStringField(step map[string]any, field string, max int) bool {
	value, ok := step[field].(string)
	return ok && value != "" && len(value) <= max
}

func validRef(value any) bool {
	if object, ok := value.(map[string]any); ok {
		if variable, exists := object["var"]; exists {
			name, ok := variable.(string)
			return len(object) == 1 && ok && validVariableName(name)
		}
		if literal, exists := object["literal"]; exists {
			return len(object) == 1 && validScalar(literal)
		}
		return false
	}
	return validScalar(value)
}

func validScalar(value any) bool {
	switch x := value.(type) {
	case nil, bool:
		return true
	case json.Number:
		n, err := x.Float64()
		return err == nil && !math.IsInf(n, 0) && !math.IsNaN(n)
	case string:
		return len(x) <= 16384
	default:
		return false
	}
}

func validBooleanRef(value any) bool {
	if object, ok := value.(map[string]any); ok {
		if variable, exists := object["var"]; exists {
			name, ok := variable.(string)
			return len(object) == 1 && ok && validVariableName(name)
		}
		_, exists := object["literal"].(bool)
		return len(object) == 1 && exists
	}
	_, ok := value.(bool)
	return ok
}

func validCondition(value any) bool {
	condition, ok := value.(map[string]any)
	if !ok || !validStringField(condition, "selector", 2048) {
		return false
	}
	state, ok := condition["state"].(string)
	if !ok {
		return false
	}
	switch state {
	case "visible", "enabled", "hidden", "imageReady", "imageMissing":
		return true
	case "textEquals", "valueEquals":
		ref, exists := condition["value"]
		return exists && validRef(ref)
	case "checkedEquals":
		ref, exists := condition["value"]
		return exists && validBooleanRef(ref)
	default:
		return false
	}
}

func workflowID(name string) string {
	digest := sha256.Sum256([]byte(name))
	return "wf_" + hex.EncodeToString(digest[:])
}
