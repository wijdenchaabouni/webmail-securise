Write-Host "Recherche du dernier run GitHub..."
$id = gh run list --limit 1 --json databaseId -q '.[0].databaseId'

Write-Host "Téléchargement des rapports..."
if (Test-Path reports) { Remove-Item -Recurse -Force reports }
gh run download $id -D reports

Write-Host "Envoi des métriques vers Pushgateway..."
node security_metrics.js reports

Write-Host "Terminé. Les métriques sont dans Prometheus."