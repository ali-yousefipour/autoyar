package nativehost

import (
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

type Store struct{ directory string }

const maxStoredWorkflows = 1000
const maxStoredWorkflowBytes int64 = 128 << 20

func NewStore() (*Store, error) {
	base, err := os.UserConfigDir()
	if err != nil {
		return nil, fmt.Errorf("locate AutoYar user configuration: %w", err)
	}
	baseInfo, err := os.Lstat(base)
	if err != nil || !baseInfo.IsDir() || baseInfo.Mode()&os.ModeSymlink != 0 {
		return nil, errors.New("user configuration path must be a real directory")
	}
	root := filepath.Join(base, "AutoYar")
	directory := filepath.Join(root, "workflows")
	for _, path := range []string{root, directory} {
		if err := os.Mkdir(path, 0700); err != nil && !os.IsExist(err) {
			return nil, fmt.Errorf("create workflow directory: %w", err)
		}
		info, err := os.Lstat(path)
		if err != nil {
			return nil, fmt.Errorf("inspect workflow directory: %w", err)
		}
		if !info.IsDir() || info.Mode()&os.ModeSymlink != 0 {
			return nil, errors.New("workflow storage path must be a real directory")
		}
	}
	return &Store{directory: directory}, nil
}

func (s *Store) Import(raw []byte) (WorkflowSummary, error) {
	name, err := validateWorkflow(raw)
	if err != nil {
		return WorkflowSummary{}, err
	}
	id := workflowID(name)
	path := s.pathFor(id)
	items, err := s.List()
	if err != nil {
		return WorkflowSummary{}, err
	}
	var storedBytes int64
	var oldSize int64
	for _, item := range items {
		info, err := os.Stat(s.pathFor(item.ID))
		if err != nil {
			return WorkflowSummary{}, err
		}
		storedBytes += info.Size()
		if item.ID == id {
			oldSize = info.Size()
		}
	}
	if oldSize == 0 && len(items) >= maxStoredWorkflows {
		return WorkflowSummary{}, errors.New("workflow library is full")
	}
	if storedBytes-oldSize+int64(len(raw)) > maxStoredWorkflowBytes {
		return WorkflowSummary{}, errors.New("workflow library exceeds 128 MiB")
	}
	temp, err := os.CreateTemp(s.directory, ".workflow-*.tmp")
	if err != nil {
		return WorkflowSummary{}, fmt.Errorf("create workflow temporary file: %w", err)
	}
	tempName := temp.Name()
	defer os.Remove(tempName)
	if err := temp.Chmod(0600); err != nil {
		temp.Close()
		return WorkflowSummary{}, err
	}
	if _, err := temp.Write(raw); err != nil {
		temp.Close()
		return WorkflowSummary{}, fmt.Errorf("write workflow: %w", err)
	}
	if err := temp.Sync(); err != nil {
		temp.Close()
		return WorkflowSummary{}, fmt.Errorf("sync workflow: %w", err)
	}
	if err := temp.Close(); err != nil {
		return WorkflowSummary{}, err
	}
	if err := os.Rename(tempName, path); err != nil {
		return WorkflowSummary{}, fmt.Errorf("commit workflow: %w", err)
	}
	info, err := os.Stat(path)
	if err != nil {
		return WorkflowSummary{}, err
	}
	return WorkflowSummary{ID: id, Name: name, UpdatedAt: info.ModTime().UTC().Format(time.RFC3339)}, nil
}

func (s *Store) List() ([]WorkflowSummary, error) {
	entries, err := os.ReadDir(s.directory)
	if err != nil {
		return nil, fmt.Errorf("list workflows: %w", err)
	}
	items := make([]WorkflowSummary, 0, len(entries))
	for _, entry := range entries {
		name := entry.Name()
		id := strings.TrimSuffix(strings.TrimPrefix(name, "workflow-"), ".json")
		if !strings.HasPrefix(name, "workflow-") || !strings.HasSuffix(name, ".json") || !workflowIDPattern.MatchString(id) {
			continue
		}
		if entry.Type()&fs.ModeSymlink != 0 || !entry.Type().IsRegular() {
			return nil, fmt.Errorf("workflow entry %q is not a regular file", name)
		}
		path := s.pathFor(id)
		info, err := os.Lstat(path)
		if err != nil || !info.Mode().IsRegular() || info.Mode()&os.ModeSymlink != 0 || info.Size() > 512*1024 {
			return nil, fmt.Errorf("workflow entry %q is invalid", name)
		}
		raw, err := os.ReadFile(path)
		if err != nil {
			return nil, err
		}
		workflowName, err := validateWorkflow(raw)
		if err != nil {
			return nil, fmt.Errorf("workflow entry %q is corrupt: %w", name, err)
		}
		if workflowID(workflowName) != id {
			return nil, fmt.Errorf("workflow entry %q has an inconsistent id", name)
		}
		items = append(items, WorkflowSummary{ID: id, Name: workflowName, UpdatedAt: info.ModTime().UTC().Format(time.RFC3339)})
	}
	sort.Slice(items, func(i, j int) bool {
		if items[i].Name == items[j].Name {
			return items[i].ID < items[j].ID
		}
		return items[i].Name < items[j].Name
	})
	return items, nil
}

func (s *Store) Export(id string) (json.RawMessage, error) {
	if !workflowIDPattern.MatchString(id) {
		return nil, errors.New("invalid workflow id")
	}
	path := s.pathFor(id)
	info, err := os.Lstat(path)
	if err != nil {
		return nil, err
	}
	if !info.Mode().IsRegular() || info.Mode()&os.ModeSymlink != 0 || info.Size() > 512*1024 {
		return nil, errors.New("workflow file is invalid")
	}
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	name, err := validateWorkflow(raw)
	if err != nil || workflowID(name) != id {
		return nil, errors.New("workflow file is corrupt")
	}
	return json.RawMessage(raw), nil
}

func (s *Store) pathFor(id string) string {
	return filepath.Join(s.directory, "workflow-"+id+".json")
}
