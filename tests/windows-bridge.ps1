# Contract test using real PowerShell parsing and invocation, with only WSL replaced.
$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
$global:ContainerBrainerTestExitCode = 0
$global:ContainerBrainerTestCalls = [System.Collections.Generic.List[object]]::new()
function global:wsl.exe {
    $global:ContainerBrainerTestCalls.Add(@($args))
    $global:LASTEXITCODE = $global:ContainerBrainerTestExitCode
    if ($args -contains 'printenv') { return '/home/test user' }
}
function Assert-Arguments($Actual, $Expected) {
    if (($Actual | ConvertTo-Json -Compress) -cne ($Expected | ConvertTo-Json -Compress)) {
        throw "Unexpected WSL arguments: $($Actual | ConvertTo-Json -Compress)"
    }
}
& (Join-Path $Root 'containerbrainer.ps1') -Distribution 'Ubuntu Test' -LinuxProjectPath '~/code/containerbrainer with spaces' -ContainerBrainerArguments @('--data-dir', '/tmp/profile $literal', 'doctor')
Assert-Arguments $global:ContainerBrainerTestCalls[0] @('--distribution', 'Ubuntu Test', '--exec', 'printenv', 'HOME')
Assert-Arguments $global:ContainerBrainerTestCalls[1] @('--distribution', 'Ubuntu Test', '--cd', '/home/test user/code/containerbrainer with spaces', '--exec', './containerbrainer', '--data-dir', '/tmp/profile $literal', 'doctor')
$global:ContainerBrainerTestCalls.Clear()
& (Join-Path $Root 'scripts/install-wsl.ps1') -Distribution 'Ubuntu Test' -LinuxProjectPath '/home/test user/code/containerbrainer'
Assert-Arguments $global:ContainerBrainerTestCalls[0] @('--distribution', 'Ubuntu Test', '--cd', '/home/test user/code/containerbrainer', '--exec', 'bash', 'scripts/install.sh')
$global:ContainerBrainerTestCalls.Clear()
$Rejected = $false
try { & (Join-Path $Root 'containerbrainer.ps1') -LinuxProjectPath '/mnt/c/project' }
catch { $Rejected = $true }
if (-not $Rejected -or $global:ContainerBrainerTestCalls.Count -ne 0) { throw 'Windows mount path was not rejected before invoking WSL.' }
$global:ContainerBrainerTestCalls.Clear()
& (Join-Path $Root 'containerbrainer.ps1') doctor
Assert-Arguments $global:ContainerBrainerTestCalls[1] @('--distribution', 'Ubuntu', '--cd', '/home/test user/code/containerbrainer', '--exec', './containerbrainer', 'doctor')
$global:ContainerBrainerTestExitCode = 37
$global:ContainerBrainerTestCalls.Clear()
& (Join-Path $Root 'containerbrainer.ps1') -LinuxProjectPath '~/code/containerbrainer'
if ($LASTEXITCODE -ne 37 -or $global:ContainerBrainerTestCalls.Count -ne 1) { throw 'Failed WSL home discovery did not stop and propagate the exit code.' }
Remove-Variable ContainerBrainerTestExitCode -Scope Global
Remove-Item Function:\wsl.exe
Remove-Variable ContainerBrainerTestCalls -Scope Global
Write-Output 'Windows bridge contracts passed: distribution, spaces, literal arguments, installer, mount rejection, and exit status.'
# The expected failure above must not become the CI wrapper's process exit status.
exit 0
