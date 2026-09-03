$models = Invoke-RestMethod -Uri 'https://openrouter.ai/api/v1/models'
$freeModels = $models.data | Where-Object { $_.id -like '*free*' }
$freeModels | Format-Table -Property id, name, context -AutoSize