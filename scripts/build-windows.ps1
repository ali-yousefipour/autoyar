$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
Push-Location $root
try {
    $sourceExtension = Join-Path $root 'extension'
    $embeddedExtension = Join-Path $root 'desktop\extension'
    $sourceFiles = Get-ChildItem -LiteralPath $sourceExtension -File | Sort-Object Name
    $embeddedFiles = Get-ChildItem -LiteralPath $embeddedExtension -File | Sort-Object Name
    if ($sourceFiles.Count -ne $embeddedFiles.Count) {
        throw 'desktop/extension does not have the same file count as extension/'
    }
    for ($i = 0; $i -lt $sourceFiles.Count; $i++) {
        if ($sourceFiles[$i].Name -ne $embeddedFiles[$i].Name) {
            throw "Embedded extension file list differs at index $i"
        }
        $sourceHash = (Get-FileHash -LiteralPath $sourceFiles[$i].FullName -Algorithm SHA256).Hash
        $embeddedHash = (Get-FileHash -LiteralPath $embeddedFiles[$i].FullName -Algorithm SHA256).Hash
        if ($sourceHash -ne $embeddedHash) {
            throw "Embedded extension file differs: $($sourceFiles[$i].Name)"
        }
    }

    Write-Output "Verified $($sourceFiles.Count) embedded extension files."
    $env:GOOS = 'windows'
    $env:GOARCH = 'amd64'
    $env:CGO_ENABLED = '0'
    Write-Output (go version)
    Push-Location (Join-Path $root 'desktop')
    try {
        go test ./...
        go vet ./...
        New-Item -ItemType Directory -Force -Path (Join-Path $root 'dist') | Out-Null
        go build -trimpath -ldflags '-s -w' -o (Join-Path $root 'dist\AutoYar-Setup-0.4.0-x64.exe') .
    }
    finally {
        Pop-Location
    }

    $setupExe = Join-Path $root 'dist\AutoYar-Setup-0.4.0-x64.exe'
    $portableExe = Join-Path $root 'dist\AutoYar-Portable-0.4.0-x64.exe'
    Copy-Item -LiteralPath $setupExe -Destination $portableExe

    $tempRoot = $env:RUNNER_TEMP
    if ([string]::IsNullOrWhiteSpace($tempRoot)) { $tempRoot = $env:TEMP }
    $runSuffix = [Guid]::NewGuid().ToString('N')
    $setupSmoke = Join-Path $tempRoot "autoyar-setup-smoke-$runSuffix"
    $portableSmoke = Join-Path $tempRoot "autoyar-portable-smoke-$runSuffix"
    New-Item -ItemType Directory -Path $setupSmoke,$portableSmoke | Out-Null

    $env:APPDATA = Join-Path $setupSmoke 'appdata'
    New-Item -ItemType Directory -Force -Path $env:APPDATA | Out-Null
    & $setupExe --extract
    $installedExtension = Join-Path $env:APPDATA 'AutoYar\extension-0.3.0'
    if (-not (Test-Path -LiteralPath $installedExtension)) { throw 'Setup smoke test did not extract the extension' }
    foreach ($file in $sourceFiles) {
        $deployed = Join-Path $installedExtension $file.Name
        if (-not (Test-Path -LiteralPath $deployed)) { throw "Setup smoke test missed $($file.Name)" }
        if ((Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $deployed -Algorithm SHA256).Hash) {
            throw "Setup smoke test hash mismatch: $($file.Name)"
        }
    }

    Copy-Item -LiteralPath $portableExe -Destination $portableSmoke
    $env:APPDATA = Join-Path $portableSmoke 'appdata-must-not-be-used'
    & (Join-Path $portableSmoke 'AutoYar-Portable-0.4.0-x64.exe') --portable --extract
    $portableExtension = Join-Path $portableSmoke 'extension-0.3.0'
    if (-not (Test-Path -LiteralPath $portableExtension)) { throw 'Portable smoke test did not extract beside its executable' }
    foreach ($file in $sourceFiles) {
        $deployed = Join-Path $portableExtension $file.Name
        if (-not (Test-Path -LiteralPath $deployed)) { throw "Portable smoke test missed $($file.Name)" }
        if ((Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $deployed -Algorithm SHA256).Hash) {
            throw "Portable smoke test hash mismatch: $($file.Name)"
        }
    }

    Compress-Archive -Path (Join-Path $sourceExtension '*') -DestinationPath (Join-Path $root 'dist\AutoYar-0.4.0-Chrome.zip') -CompressionLevel Optimal -Force
    $portablePackage = Join-Path $tempRoot "autoyar-portable-package-$runSuffix"
    New-Item -ItemType Directory -Path $portablePackage | Out-Null
    Copy-Item -LiteralPath $portableExe -Destination $portablePackage
    Copy-Item -LiteralPath (Join-Path $root 'README.md') -Destination $portablePackage
    Copy-Item -LiteralPath (Join-Path $root 'docs\INSTALL.md') -Destination $portablePackage
    Compress-Archive -Path (Join-Path $portablePackage '*') -DestinationPath (Join-Path $root 'dist\AutoYar-Portable-0.4.0-x64.zip') -CompressionLevel Optimal -Force

    $enterprisePackage = Join-Path $tempRoot "autoyar-enterprise-package-$runSuffix"
    $enterpriseExtension = Join-Path $enterprisePackage 'extension'
    New-Item -ItemType Directory -Path $enterpriseExtension -Force | Out-Null
    Copy-Item -Path (Join-Path $sourceExtension '*') -Destination $enterpriseExtension -Recurse -Force
    Copy-Item -LiteralPath (Join-Path $root 'docs\ENTERPRISE_INSTALL.md') -Destination $enterprisePackage
    Compress-Archive -Path (Join-Path $enterprisePackage '*') -DestinationPath (Join-Path $root 'dist\AutoYar-0.4.0-Enterprise.zip') -CompressionLevel Optimal -Force

    $sourceArchive = Join-Path $root 'dist\AutoYar-0.4.0-Source.zip'
    git archive --format=zip --prefix=AutoYar-0.4.0/ --output $sourceArchive HEAD
    node (Join-Path $root 'scripts\package-release.mjs')
}
finally {
    Pop-Location
}
