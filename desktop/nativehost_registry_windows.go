//go:build windows

package main

import (
	"encoding/binary"
	"errors"
	"fmt"
	"syscall"
)

const nativeHostRegistrySubkey = `Software\Google\Chrome\NativeMessagingHosts\com.autoyar.native`

func nativeHostRegistryManifestPath() (string, error) {
	subkey, err := syscall.UTF16PtrFromString(nativeHostRegistrySubkey)
	if err != nil {
		return "", err
	}
	var key syscall.Handle
	if err := syscall.RegOpenKeyEx(syscall.HKEY_CURRENT_USER, subkey, 0, syscall.KEY_QUERY_VALUE, &key); err != nil {
		if errors.Is(err, syscall.ERROR_FILE_NOT_FOUND) {
			return "", errNativeHostNotRegistered
		}
		return "", fmt.Errorf("open Native Messaging registry key: %w", err)
	}
	defer syscall.RegCloseKey(key)

	var valueType uint32
	var size uint32
	err = syscall.RegQueryValueEx(key, nil, nil, &valueType, nil, &size)
	if err != nil && !errors.Is(err, syscall.ERROR_MORE_DATA) {
		if errors.Is(err, syscall.ERROR_FILE_NOT_FOUND) {
			return "", errNativeHostNotRegistered
		}
		return "", fmt.Errorf("read Native Messaging registry value size: %w", err)
	}
	if valueType != syscall.REG_SZ || size < 2 || size > 65536 || size%2 != 0 {
		return "", errors.New("Native Messaging registry value is not a valid REG_SZ path")
	}

	data := make([]byte, size)
	readSize := uint32(len(data))
	if err := syscall.RegQueryValueEx(key, nil, nil, &valueType, &data[0], &readSize); err != nil {
		return "", fmt.Errorf("read Native Messaging registry path: %w", err)
	}
	if valueType != syscall.REG_SZ || readSize > uint32(len(data)) || readSize%2 != 0 {
		return "", errors.New("Native Messaging registry path changed during read")
	}
	units := make([]uint16, readSize/2)
	for i := range units {
		units[i] = binary.LittleEndian.Uint16(data[i*2 : i*2+2])
	}
	path := syscall.UTF16ToString(units)
	if path == "" {
		return "", errors.New("Native Messaging registry path is empty")
	}
	return path, nil
}
