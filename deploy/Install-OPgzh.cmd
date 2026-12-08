@echo off
setlocal
set "OPGZH_BUNDLE=%~dp0"
set "OPGZH_CHECK_ONLY="
if /I "%~1"=="/verify" set "OPGZH_CHECK_ONLY=1"

powershell.exe -NoProfile -Command ^
 "$ErrorActionPreference='Stop'; $name='OP-layout-assistant-v1.9.5.zip'; $bundle=$env:OPGZH_BUNDLE; $zip=Join-Path $bundle $name; if (!(Test-Path -LiteralPath $zip -PathType Leaf)) { $bundle=Join-Path $bundle '..\packages\v1.9.5'; $zip=Join-Path $bundle $name }; $checksum=Join-Path $bundle ($name + '.sha256'); if (!(Test-Path -LiteralPath $zip -PathType Leaf) -or !(Test-Path -LiteralPath $checksum -PathType Leaf)) { throw 'The extension ZIP or its checksum file is missing.' }; $expected=(Get-Content -LiteralPath $checksum -Raw).Trim(); $sha=[Security.Cryptography.SHA256]::Create(); $stream=[IO.File]::OpenRead($zip); try { $actual=[BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') } finally { $stream.Dispose(); $sha.Dispose() }; if ($actual -ne $expected) { throw 'The extension ZIP failed its SHA-256 check.' }; if ($env:OPGZH_CHECK_ONLY) { Write-Host 'Package checksum verified.'; exit 0 }; $destination=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'OPgzh'; Add-Type -AssemblyName System.IO.Compression.FileSystem; $root=[IO.Path]::GetFullPath($destination)+[IO.Path]::DirectorySeparatorChar; $archive=[IO.Compression.ZipFile]::OpenRead($zip); try { foreach ($entry in $archive.Entries) { $target=[IO.Path]::GetFullPath((Join-Path $root $entry.FullName)); if (!$target.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)) { throw 'An archive entry is outside the extension folder.' }; if (!$entry.Name) { [IO.Directory]::CreateDirectory($target) | Out-Null } else { [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target)) | Out-Null; [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$target,$true) } } } finally { $archive.Dispose() }; $extension=Join-Path $destination 'editorial-studio'; $manifest=Get-Content -LiteralPath (Join-Path $extension 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json; if ($manifest.version -ne '1.9.5') { throw 'Unexpected manifest version.' }; Write-Host 'Extension folder:'; Write-Host $extension; Write-Host 'First install: Developer mode > Load unpacked > select the folder above.'; Write-Host 'Already loaded from that folder: click Reload on the OPgzh card.'; $chrome=(Get-Command chrome.exe -ErrorAction SilentlyContinue).Source; if (!$chrome) { $chrome=@($env:ProgramFiles,${env:ProgramFiles(x86)},$env:LOCALAPPDATA) | Where-Object { $_ } | ForEach-Object { Join-Path $_ 'Google\Chrome\Application\chrome.exe' } | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1 }; if ($chrome) { Start-Process -FilePath $chrome -ArgumentList 'chrome://extensions/' } else { Write-Host 'Open chrome://extensions/ manually after installing Chrome.' }"

set "OPGZH_EXIT=%ERRORLEVEL%"
if not defined OPGZH_CHECK_ONLY pause
exit /b %OPGZH_EXIT%












