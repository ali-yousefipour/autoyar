//go:build !windows

package main

import "errors"

func nativeHostRegistryManifestPath() (string, error) {
	return "", errors.New("Native Messaging registry integration is available on Windows only")
}
