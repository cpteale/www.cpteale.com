[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][string]$File,
    [Parameter(Mandatory)][ValidatePattern('^[a-fA-F0-9]{40}$')][string]$Thumbprint,
    [Parameter(Mandatory)][ValidatePattern('^https://')][string]$TimestampUrl
)
$ErrorActionPreference = 'Stop'
$path = (Resolve-Path -LiteralPath $File).Path
if ([IO.Path]::GetExtension($path) -notin @('.exe','.msi','.dll','.msix')) { throw 'Unsupported package' }
$cert = Get-ChildItem -Path Cert:\CurrentUser\My -CodeSigningCert | Where-Object { $_.Thumbprint -eq $Thumbprint -and $_.HasPrivateKey -and $_.NotAfter -gt (Get-Date) }
if (-not $cert) { throw 'Missing or expired signing certificate' }
if ((Get-AuthenticodeSignature -LiteralPath $path).Status -ne 'NotSigned') { throw 'Expected an unsigned build' }
$tool = (Get-Command signtool.exe -CommandType Application -ErrorAction Stop).Source
if ($PSCmdlet.ShouldProcess($path, 'Sign and verify release')) {
    & $tool sign /sha1 $Thumbprint /fd SHA256 /tr $TimestampUrl /td SHA256 $path
    if ($LASTEXITCODE) { throw 'Signing failed' }
    & $tool verify /pa /tw $path
    if ($LASTEXITCODE) { throw 'Verification failed' }
    Get-FileHash -LiteralPath $path -Algorithm SHA256
}
