param(
    [ValidateSet('columbus', 'police')]
    [string]$Dataset = 'columbus'
)

$ErrorActionPreference = 'Stop'
$registries = @(
    'HKLM:/SOFTWARE/Microsoft/Windows/CurrentVersion/Uninstall',
    'HKLM:/SOFTWARE/WOW6432Node/Microsoft/Windows/CurrentVersion/Uninstall',
    'HKCU:/SOFTWARE/Microsoft/Windows/CurrentVersion/Uninstall'
)
$executables = foreach ($registry in $registries) {
    if (!(Test-Path -LiteralPath $registry)) { continue }
    foreach ($entry in Get-ChildItem -LiteralPath $registry) {
        $app = Get-ItemProperty -LiteralPath $entry.PSPath
        if ($app.DisplayName -match '^GeoDa(?:\s|$)' -and $app.InstallLocation) {
            Join-Path $app.InstallLocation 'GeoDa.exe'
        }
    }
}
$geoda = $executables | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } |
    Select-Object -First 1
if (!$geoda) { throw 'GeoDa was not found. Install GeoDa for Windows from its official website.' }

$source = Join-Path (Split-Path -Parent $PSScriptRoot) "data/$Dataset.shp"
if (!(Test-Path -LiteralPath $source -PathType Leaf)) { throw "Missing sample layer: $Dataset.shp" }
Start-Process -FilePath $geoda -ArgumentList ('"' + $source + '"') -WindowStyle Normal
