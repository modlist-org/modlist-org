# Installs the modlist CLI on Windows.
#
#   irm https://modlist.org/install.ps1 | iex
#
# MODLIST_VERSION      version to install, such as 0.1.0 (default: the latest)
# MODLIST_INSTALL_DIR  directory to install in (default: %LOCALAPPDATA%\Programs\modlist)
#
# modlist.org serves the copy in modlist-org's public/; change both.

# A function, so nothing runs when the script is cut short, and settings stay out of the caller's session
function Install-Modlist {
    $ErrorActionPreference = 'Stop'
    # Windows PowerShell draws its progress bar so slowly that downloads crawl
    $ProgressPreference = 'SilentlyContinue'
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

    $repoUrl = 'https://github.com/modlist-org/modlist-org-cli'
    # Windows on Arm runs x64 programs too
    $target = 'x86_64-pc-windows-msvc'
    if (-not [Environment]::Is64BitOperatingSystem) { throw 'There is no build for 32-bit Windows.' }

    $dir = if ($env:MODLIST_INSTALL_DIR) { $env:MODLIST_INSTALL_DIR } else { Join-Path $env:LOCALAPPDATA 'Programs\modlist' }
    $base = if ($env:MODLIST_DOWNLOAD_URL) { $env:MODLIST_DOWNLOAD_URL }
        elseif ($env:MODLIST_VERSION) { "$repoUrl/releases/download/v$($env:MODLIST_VERSION -replace '^v', '')" }
        else { "$repoUrl/releases/latest/download" }
    $archive = "modlist-$target.zip"

    $work = Join-Path ([IO.Path]::GetTempPath()) "modlist-install-$([Guid]::NewGuid())"
    New-Item -ItemType Directory -Path $work | Out-Null
    try {
        Write-Host "Downloading modlist for $target..."
        $zip = Join-Path $work $archive
        $sums = Join-Path $work 'SHA256SUMS'
        Invoke-WebRequest -UseBasicParsing "$base/$archive" -OutFile $zip
        Invoke-WebRequest -UseBasicParsing "$base/SHA256SUMS" -OutFile $sums

        $line = Get-Content $sums | Where-Object { ($_ -split '\s+')[1] -eq $archive } | Select-Object -First 1
        if (-not $line) { throw "SHA256SUMS does not list $archive." }
        $expected = ($line -split '\s+')[0]
        if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $expected) { throw 'The download is damaged (checksum mismatch).' }

        Expand-Archive $zip -DestinationPath $work
        $installed = & (Join-Path $work 'modlist.exe') --version
        if ($LASTEXITCODE -ne 0) { throw 'The downloaded modlist does not run on this system.' }
        New-Item -ItemType Directory -Force -Path $dir | Out-Null
        Move-Item -Force (Join-Path $work 'modlist.exe') (Join-Path $dir 'modlist.exe')
    }
    finally {
        Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
    }
    Write-Host "Installed $installed to $dir\modlist.exe"

    # Read PATH unexpanded, so entries like %USERPROFILE%\bin are kept as they are
    $key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment', $true)
    $path = [string]$key.GetValue('Path', '', 'DoNotExpandEnvironmentNames')
    if (($path -split ';') -notcontains $dir) {
        $key.SetValue('Path', (@($path.TrimEnd(';'), $dir) | Where-Object { $_ }) -join ';', 'ExpandString')
        # Setting any variable this way tells running programs that the environment changed
        [Environment]::SetEnvironmentVariable('MODLIST_PATH_NOTICE', '1', 'User')
        [Environment]::SetEnvironmentVariable('MODLIST_PATH_NOTICE', $null, 'User')
        Write-Host "Added $dir to your PATH."
    }
    $key.Close()
    if (($env:Path -split ';') -notcontains $dir) { $env:Path = "$env:Path;$dir" }
    Write-Host 'Run: modlist --help'
}

Install-Modlist
