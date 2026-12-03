# questions.csv 를 읽어 홈페이지가 쓰는 questions.js 를 만듭니다.
$ErrorActionPreference = 'Stop'
try {
    $bytes = [IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'questions.csv'))
    # 엑셀에서 저장한 형식(UTF-8 또는 한글 ANSI)을 모두 읽습니다.
    try { $text = (New-Object Text.UTF8Encoding($false, $true)).GetString($bytes) }
    catch { $text = [Text.Encoding]::GetEncoding(949).GetString($bytes) }
    $rows = @($text.TrimStart([char]0xFEFF) | ConvertFrom-Csv)

    $topics = @{ '태양계' = 'solar'; '금성' = 'venus'; '지구' = 'earth'; '화성' = 'mars'; '목성' = 'jupiter'; '토성' = 'saturn'; '천왕성' = 'uranus'; '해왕성' = 'neptune'; '일반' = '' }
    $line = 1
    $list = @(foreach ($row in $rows) {
        $line++
        $values = @($row.'묶음', $row.'문제', $row.'보기1', $row.'보기2', $row.'보기3', $row.'보기4', $row.'정답', $row.'해설')
        if (-not ($values -join '').Trim()) { continue }
        if (@($values | Where-Object { -not "$_".Trim() }).Count) { throw "${line}번째 줄: 빈 칸이 있거나 첫 줄 제목이 바뀌었습니다." }
        $group = $row.'묶음'.Trim()
        if (-not $topics.ContainsKey($group)) { throw "${line}번째 줄: 묶음은 태양계, 금성, 지구, 화성, 목성, 토성, 천왕성, 해왕성, 일반 중 하나여야 합니다." }
        if ($row.'정답'.Trim() -notmatch '^[1234]$') { throw "${line}번째 줄: 정답은 1, 2, 3, 4 중 하나여야 합니다." }
        [ordered]@{ q = $row.'문제'; choices = @($row.'보기1', $row.'보기2', $row.'보기3', $row.'보기4'); answer = [int]$row.'정답'.Trim() - 1; why = $row.'해설'; review = "$($row.'오답풀이')"; topic = $topics[$group] }
    })
    if (-not $list.Count) { throw '문제가 하나도 없습니다.' }

    $js = "// 자동으로 만든 파일입니다. 직접 고치지 말고 questions.csv 를 고친 뒤 문제반영.bat 을 실행하세요.`nwindow.QUIZ_DATA = " + (ConvertTo-Json -InputObject $list -Depth 4) + ";`n"
    [IO.File]::WriteAllText((Join-Path $PSScriptRoot 'questions.js'), $js, (New-Object Text.UTF8Encoding($false)))
    Write-Host "문제 $($list.Count)개를 반영했습니다. 홈페이지에서 F5를 누르세요."
}
catch {
    Write-Host "반영하지 못했습니다: $($_.Exception.Message)"
    exit 1
}