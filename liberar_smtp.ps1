# Script para Liberar Portas SMTP no Firewall do Windows
# Utilitário local — ajuste caminhos e regras de firewall conforme seu ambiente

$ports = @(25, 465, 587, 2525)
$ruleNameIn = "NEXUS_SMTP_INBOUND"
$ruleNameOut = "NEXUS_SMTP_OUTBOUND"

Write-Host "--- Iniciando Liberação de Portas SMTP ---" -ForegroundColor Cyan

# Remove regras antigas para evitar duplicidade
Remove-NetFirewallRule -DisplayName $ruleNameIn -ErrorAction SilentlyContinue
Remove-NetFirewallRule -DisplayName $ruleNameOut -ErrorAction SilentlyContinue

# Criar Regra de Entrada (Inbound)
Write-Host "Criando regra de ENTRADA para as portas: $($ports -join ', ')..."
New-NetFirewallRule -DisplayName $ruleNameIn `
                    -Direction Inbound `
                    -LocalPort $ports `
                    -Protocol TCP `
                    -Action Allow `
                    -Description "Liberação para o Painel SMTP Nexus"

# Criar Regra de Saída (Outbound)
Write-Host "Criando regra de SAÍDA para as portas: $($ports -join ', ')..."
New-NetFirewallRule -DisplayName $ruleNameOut `
                    -Direction Outbound `
                    -LocalPort $ports `
                    -Protocol TCP `
                    -Action Allow `
                    -Description "Liberação para envios do Worker Nexus"

Write-Host "✅ Portas liberadas com sucesso!" -ForegroundColor Green
Write-Host "DICA: Se o erro persistir, o bloqueio pode ser no seu ROTEADOR ou no seu PROVEDOR de Internet." -ForegroundColor Yellow
