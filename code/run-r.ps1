$ErrorActionPreference = 'Stop'
$rscript = Get-Command Rscript -CommandType Application

# cli 3.6.6 reads this Windows variable during process shutdown.
if (!$env:PROCESSOR_ARCHITECTURE) {
    $env:PROCESSOR_ARCHITECTURE = switch ([Runtime.InteropServices.RuntimeInformation]::OSArchitecture) {
        'X64' { 'AMD64' }
        'Arm64' { 'ARM64' }
        'X86' { 'x86' }
        default { throw 'Unable to determine the Windows processor architecture.' }
    }
}

if ($env:LC_ALL -eq 'C.UTF-8') {
    $env:LC_ALL = '.UTF-8'
}

& $rscript.Source @args
exit $LASTEXITCODE
