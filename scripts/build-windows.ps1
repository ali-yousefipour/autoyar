$ErrorActionPreference = 'Stop'
$releaseVersion = '0.6.0'
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
Push-Location $root

function Invoke-AutoYarExtractionSmoke([string]$executablePath, [string]$arguments, [string]$appDataPath) {
    $startInfo = [System.Diagnostics.ProcessStartInfo]::new()
    $startInfo.FileName = $executablePath
    $startInfo.Arguments = $arguments
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardInput = $true
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $startInfo.EnvironmentVariables['APPDATA'] = $appDataPath

    $process = [System.Diagnostics.Process]::new()
    $process.StartInfo = $startInfo
    if (-not $process.Start()) { throw "Could not start extraction smoke executable: $executablePath" }
    $process.StandardInput.Close()
    if (-not $process.WaitForExit(15000)) {
        $process.Kill()
        throw "Extraction smoke executable timed out: $executablePath"
    }
    $stdout = $process.StandardOutput.ReadToEnd()
    $stderr = $process.StandardError.ReadToEnd()
    if ($process.ExitCode -ne 0) {
        throw "Extraction smoke executable failed ($($process.ExitCode)): $stderr $stdout"
    }
    return $stdout
}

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

    Write-Output (go version)
    Push-Location (Join-Path $root 'desktop')
    try {
        go mod tidy
        if ($LASTEXITCODE -ne 0) { throw 'Go module tidy failed' }
        go install github.com/wailsapp/wails/v3/cmd/wails3@v3.1.0
        if ($LASTEXITCODE -ne 0) { throw 'Wails CLI installation failed' }
        $goPath = (go env GOPATH).Trim().Split([System.IO.Path]::PathSeparator)[0]
        $goBin = Join-Path $goPath 'bin'
        $env:PATH = "$goBin;$env:PATH"
        wails3 generate bindings -b
        if ($LASTEXITCODE -ne 0) { throw 'Wails service binding generation failed' }
        $bindingsRoot = Join-Path (Get-Location) 'frontend\bindings'
        $desktopBinding = Join-Path $bindingsRoot 'github.com\ali-yousefipour\autoyar\desktop\desktopservice.js'
        if (-not (Test-Path -LiteralPath $desktopBinding -PathType Leaf)) {
            throw 'Wails did not generate the DesktopService bindings imported by the frontend'
        }
        if (-not (Select-String -LiteralPath $desktopBinding -SimpleMatch 'GetOverview' -Quiet)) {
            throw 'Generated DesktopService bindings do not include GetOverview'
        }
        $unbundledRuntimeImport = Get-ChildItem -LiteralPath $bindingsRoot -Recurse -File -Filter '*.js' |
            Select-String -Pattern 'from\s+["'']@wailsio/runtime["'']' |
            Select-Object -First 1
        if ($unbundledRuntimeImport) {
            throw 'Generated Wails bindings still import @wailsio/runtime without a frontend bundler'
        }

        $env:GOOS = 'windows'
        $env:GOARCH = 'amd64'
        $env:CGO_ENABLED = '0'
        go test ./...
        if ($LASTEXITCODE -ne 0) { throw 'Go tests failed' }
        go vet ./...
        if ($LASTEXITCODE -ne 0) { throw 'Go static analysis failed' }
        New-Item -ItemType Directory -Force -Path (Join-Path $root 'dist') | Out-Null
        $setupPath = Join-Path $root "dist\AutoYar-Setup-$releaseVersion-x64.exe"
        go build -trimpath -tags production -ldflags '-s -w -H=windowsgui' -o $setupPath .
        if ($LASTEXITCODE -ne 0) { throw 'Windows GUI build failed' }
    }
    finally {
        Pop-Location
        Remove-Item Env:GOOS,Env:GOARCH,Env:CGO_ENABLED -ErrorAction SilentlyContinue
    }

    # Verify that a GUI-subsystem build still serves Chrome's standard-I/O protocol.
    $tempRoot = $env:RUNNER_TEMP
    if ([string]::IsNullOrWhiteSpace($tempRoot)) { $tempRoot = $env:TEMP }
    $hostSmoke = Join-Path $tempRoot "autoyar-native-host-smoke-$([Guid]::NewGuid().ToString('N'))"
    New-Item -ItemType Directory -Path $hostSmoke | Out-Null
    $hostExe = Join-Path $hostSmoke "autoyar-native-host-$releaseVersion.exe"
    Copy-Item -LiteralPath (Join-Path $root "dist\AutoYar-Setup-$releaseVersion-x64.exe") -Destination $hostExe
    $extensionOrigin = 'chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/'
    $hostManifest = @{
        name = 'com.autoyar.native'
        description = 'AutoYar synthetic pipe smoke test'
        path = $hostExe
        type = 'stdio'
        allowed_origins = @($extensionOrigin)
    } | ConvertTo-Json -Compress
    [System.IO.File]::WriteAllText((Join-Path $hostSmoke 'com.autoyar.native.json'), $hostManifest, [System.Text.UTF8Encoding]::new($false))
    $hostStart = [System.Diagnostics.ProcessStartInfo]::new()
    $hostStart.FileName = $hostExe
    $hostStart.Arguments = $extensionOrigin
    $hostStart.UseShellExecute = $false
    $hostStart.CreateNoWindow = $true
    $hostStart.RedirectStandardInput = $true
    $hostStart.RedirectStandardOutput = $true
    $hostStart.RedirectStandardError = $true
    $hostAppData = Join-Path $hostSmoke 'appdata'
    New-Item -ItemType Directory -Path $hostAppData | Out-Null
    $hostStart.EnvironmentVariables['APPDATA'] = $hostAppData
    $hostProcess = [System.Diagnostics.Process]::new()
    $hostProcess.StartInfo = $hostStart
    if (-not $hostProcess.Start()) { throw 'Could not start the Native Messaging pipe smoke test' }
    $frame = [System.Text.Encoding]::UTF8.GetBytes('{"protocolVersion":1,"id":"build-smoke","command":"PING","payload":{}}')
    $prefix = [System.BitConverter]::GetBytes([uint32]$frame.Length)
    $hostProcess.StandardInput.BaseStream.Write($prefix, 0, $prefix.Length)
    $hostProcess.StandardInput.BaseStream.Write($frame, 0, $frame.Length)
    $hostProcess.StandardInput.Close()
    if (-not $hostProcess.WaitForExit(15000)) { $hostProcess.Kill(); throw 'Native Messaging pipe smoke test timed out' }
    if ($hostProcess.ExitCode -ne 0) { throw "Native Messaging pipe smoke test failed: $($hostProcess.StandardError.ReadToEnd())" }
    $hostOutput = $hostProcess.StandardOutput.BaseStream
    $header = New-Object byte[] 4
    for ($i = 0; $i -lt 4; $i++) {
        $value = $hostOutput.ReadByte()
        if ($value -lt 0) { throw 'Native Messaging pipe smoke test returned no frame' }
        $header[$i] = [byte]$value
    }
    $responseLength = [System.BitConverter]::ToUInt32($header, 0)
    if ($responseLength -eq 0 -or $responseLength -gt 1048576) { throw 'Native Messaging pipe smoke test returned an invalid frame length' }
    $responseBytes = New-Object byte[] $responseLength
    for ($i = 0; $i -lt $responseBytes.Length; $i++) {
        $value = $hostOutput.ReadByte()
        if ($value -lt 0) { throw 'Native Messaging pipe smoke test returned a truncated frame' }
        $responseBytes[$i] = [byte]$value
    }
    $responseText = [System.Text.Encoding]::UTF8.GetString($responseBytes)
    if ($responseText -notmatch '"ok":true' -or $responseText -notmatch '"pong":true') { throw "Native Messaging pipe smoke test response was invalid: $responseText" }
    Write-Output 'Verified Wails bindings, Windows GUI executable, and Native Messaging stdio pipe.'

    $setupExe = Join-Path $root "dist\AutoYar-Setup-$releaseVersion-x64.exe"
    $portableExe = Join-Path $root "dist\AutoYar-Portable-$releaseVersion-x64.exe"
    Copy-Item -LiteralPath $setupExe -Destination $portableExe

    $runSuffix = [Guid]::NewGuid().ToString('N')
    $setupSmoke = Join-Path $tempRoot "autoyar-setup-smoke-$runSuffix"
    $portableSmoke = Join-Path $tempRoot "autoyar-portable-smoke-$runSuffix"
    New-Item -ItemType Directory -Path $setupSmoke,$portableSmoke | Out-Null

    $setupAppData = Join-Path $setupSmoke 'appdata'
    New-Item -ItemType Directory -Force -Path $setupAppData | Out-Null
    $setupOutput = Invoke-AutoYarExtractionSmoke $setupExe '--extract' $setupAppData
    $setupOutput | Write-Output
    $installedExtension = Join-Path $setupAppData 'AutoYar\extension-0.3.0'
    if (-not (Test-Path -LiteralPath $installedExtension)) {
        Write-Output "Setup smoke expected extension at: $installedExtension"
        Get-ChildItem -LiteralPath $setupSmoke -Force -Recurse | Select-Object -ExpandProperty FullName | Write-Output
        throw 'Setup smoke test did not extract the extension'
    }
    foreach ($file in $sourceFiles) {
        $deployed = Join-Path $installedExtension $file.Name
        if (-not (Test-Path -LiteralPath $deployed)) { throw "Setup smoke test missed $($file.Name)" }
        if ((Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $deployed -Algorithm SHA256).Hash) {
            throw "Setup smoke test hash mismatch: $($file.Name)"
        }
    }

    Copy-Item -LiteralPath $portableExe -Destination $portableSmoke
    $portableAppData = Join-Path $portableSmoke 'appdata-must-not-be-used'
    $portableOutput = Invoke-AutoYarExtractionSmoke (Join-Path $portableSmoke "AutoYar-Portable-$releaseVersion-x64.exe") '--portable --extract' $portableAppData
    $portableOutput | Write-Output
    if (Test-Path -LiteralPath $portableAppData) { throw 'Portable smoke test unexpectedly used APPDATA' }
    $portableExtension = Join-Path $portableSmoke 'extension-0.3.0'
    if (-not (Test-Path -LiteralPath $portableExtension)) { throw 'Portable smoke test did not extract beside its executable' }
    foreach ($file in $sourceFiles) {
        $deployed = Join-Path $portableExtension $file.Name
        if (-not (Test-Path -LiteralPath $deployed)) { throw "Portable smoke test missed $($file.Name)" }
        if ((Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $deployed -Algorithm SHA256).Hash) {
            throw "Portable smoke test hash mismatch: $($file.Name)"
        }
    }

    Compress-Archive -Path (Join-Path $sourceExtension '*') -DestinationPath (Join-Path $root "dist\AutoYar-$releaseVersion-Chrome.zip") -CompressionLevel Optimal -Force
    $portablePackage = Join-Path $tempRoot "autoyar-portable-package-$runSuffix"
    New-Item -ItemType Directory -Path $portablePackage | Out-Null
    Copy-Item -LiteralPath $portableExe -Destination $portablePackage
    Copy-Item -LiteralPath (Join-Path $root 'README.md') -Destination $portablePackage
    Copy-Item -LiteralPath (Join-Path $root 'docs\INSTALL.md') -Destination $portablePackage
    Compress-Archive -Path (Join-Path $portablePackage '*') -DestinationPath (Join-Path $root "dist\AutoYar-Portable-$releaseVersion-x64.zip") -CompressionLevel Optimal -Force

    $enterprisePackage = Join-Path $tempRoot "autoyar-enterprise-package-$runSuffix"
    $enterpriseExtension = Join-Path $enterprisePackage 'extension'
    New-Item -ItemType Directory -Path $enterpriseExtension -Force | Out-Null
    Copy-Item -Path (Join-Path $sourceExtension '*') -Destination $enterpriseExtension -Recurse -Force
    Copy-Item -LiteralPath (Join-Path $root 'docs\ENTERPRISE_INSTALL.md') -Destination $enterprisePackage
    Compress-Archive -Path (Join-Path $enterprisePackage '*') -DestinationPath (Join-Path $root "dist\AutoYar-$releaseVersion-Enterprise.zip") -CompressionLevel Optimal -Force

    $sourceArchive = Join-Path $root "dist\AutoYar-$releaseVersion-Source.zip"
    git archive --format=zip --prefix="AutoYar-$releaseVersion/" --output $sourceArchive HEAD
    node (Join-Path $root 'scripts\package-release.mjs')
}
finally {
    Pop-Location
}
