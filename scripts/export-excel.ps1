param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('ingredients', 'categories')]
  [string]$Report,

  [string]$BaseUrl = 'http://localhost:5000/api',
  [string]$OutputDirectory = (Get-Location).Path,
  [string]$Token,
  [switch]$Deleted,
  [string]$Search,
  [Nullable[int]]$CategoryId,
  [ValidateSet('in_stock', 'low_stock', 'out_of_stock')]
  [string]$Status
)

$ErrorActionPreference = 'Stop'
$BaseUrl = $BaseUrl.TrimEnd('/')

function Get-ApiToken {
  param([string]$ApiBaseUrl)

  $email = Read-Host 'Login email'
  $securePassword = Read-Host 'Login password' -AsSecureString
  $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)

  try {
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    $body = @{ email = $email; password = $password } | ConvertTo-Json -Compress
    $login = Invoke-RestMethod `
      -Method Post `
      -Uri "$ApiBaseUrl/auth/login" `
      -ContentType 'application/json' `
      -Body $body

    if (-not $login.success -or -not $login.data.token) {
      throw 'Login succeeded without returning a JWT.'
    }

    return $login.data.token
  }
  finally {
    if ($passwordPointer -ne [IntPtr]::Zero) {
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    }
    $password = $null
    $body = $null
  }
}

if ([string]::IsNullOrWhiteSpace($Token)) {
  $Token = Get-ApiToken -ApiBaseUrl $BaseUrl
}

$query = [System.Collections.Generic.List[string]]::new()
$query.Add("is_deleted=$($Deleted.IsPresent.ToString().ToLowerInvariant())")

if ($Report -eq 'ingredients') {
  if ($null -ne $CategoryId) {
    $query.Add("category_id=$CategoryId")
  }
  if (-not [string]::IsNullOrWhiteSpace($Status)) {
    $query.Add("status=$([uri]::EscapeDataString($Status))")
  }
  if (-not [string]::IsNullOrWhiteSpace($Search)) {
    $query.Add("search=$([uri]::EscapeDataString($Search.Trim()))")
  }
}
elseif ($null -ne $CategoryId -or -not [string]::IsNullOrWhiteSpace($Status) -or -not [string]::IsNullOrWhiteSpace($Search)) {
  throw 'Search, CategoryId, and Status are only supported for ingredient exports.'
}

$uri = "$BaseUrl/$Report/export?$($query -join '&')"
$temporaryFile = [System.IO.Path]::GetTempFileName()

try {
  $response = Invoke-WebRequest `
    -Method Get `
    -Uri $uri `
    -Headers @{ Authorization = "Bearer $Token" } `
    -OutFile $temporaryFile `
    -PassThru `
    -UseBasicParsing

  $contentDisposition = $response.Headers['Content-Disposition']
  if ($contentDisposition -notmatch 'filename="(?<filename>[^"]+\.xlsx)"') {
    throw 'The server response did not include an XLSX filename in Content-Disposition.'
  }

  $fileName = $Matches.filename
  if ([System.IO.Path]::GetFileName($fileName) -ne $fileName) {
    throw 'The server returned an invalid filename.'
  }

  if (-not (Test-Path -LiteralPath $OutputDirectory -PathType Container)) {
    New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
  }

  $outputPath = Join-Path $OutputDirectory $fileName
  if (Test-Path -LiteralPath $outputPath) {
    throw "File already exists: $outputPath"
  }

  Move-Item -LiteralPath $temporaryFile -Destination $outputPath
  Write-Host "Export saved: $outputPath" -ForegroundColor Green
}
catch {
  $detail = $_.ErrorDetails.Message
  if ([string]::IsNullOrWhiteSpace($detail)) {
    $detail = $_.Exception.Message
  }
  Write-Error "Export failed: $detail"
}
finally {
  if (Test-Path -LiteralPath $temporaryFile) {
    Remove-Item -LiteralPath $temporaryFile -Force
  }
}
