$models = Invoke-RestMethod -Uri 'https://openrouter.ai/api/v1/models'
# Get recommended/free coding models
$codingModels = $models.data | Where-Object { 
    $_.id -like '*gemma*' -or 
    $_.id -like '*nemotron*3*b*' -or 
    $_.id -like '*minimax*m3*' -or
    $_.id -like '*north*code*' -or
    $_.id -like '*deepseek*7b*'
}
$codingModels | Format-Table -Property id, name, context, created -AutoSize

echo "`n--- Top Free Coding Models ---"
$topModels = $models.data | Select-Object -Skip 0 -First 50 | Sort-Object -Property @{Expression={if($_.id -like '*gemma*' -or $_.id -like '*deepseek*' -or $_.id -like '*nemotron*' -or $_.id -like '*minimax*' -or $_.id -like '*code*'){0}else{1}}} 
$topModels | Where-Object { $_.id -like '*free*' -or $_.id -like '*code*' } | Select-Object -First 20 id, name, context | Format-Table -AutoSize