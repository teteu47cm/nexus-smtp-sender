import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { setTimeout } from 'node:timers/promises';
import chalk from 'chalk';
import { Mailer } from './core/mailer.js';
import { createRequire } from 'node:module';
import path from 'path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const config = require('../config.json');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const recipientsPath = process.argv[2];
const smtpsPath = path.join(__dirname, '..', 'bin', 'contas'); 
const contentPath = process.argv[3];
const contentType = process.argv[4];

console.log("Iniciando Filtro de Qualidade de SMTPs...");
console.log(`Lista de E-mails: ${recipientsPath}`);
console.log(`Lista de SMTPs (Auto): ${smtpsPath}`);

if (!recipientsPath || !contentPath || !contentType) {
    console.error('Erro: Caminhos obrigatórios não fornecidos para o filtro.');
    process.exit(1);
}

if (!existsSync(smtpsPath)) {
    console.error('Erro: Arquivo bin/contas não encontrado.');
    process.exit(1);
}

// 1. Carregar SMTPs - Suporta ";" ou ":"
let accounts = readFileSync(smtpsPath, 'utf-8')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(e => {
        if (e.includes(';')) return e.split(';');
        return e.split(':');
    });

if (accounts.length === 0) {
    console.error("Erro: Nenhum SMTP encontrado em bin/contas.");
    process.exit(1);
}

// 2. Carregar Lista de E-mails
const emailData = readFileSync(recipientsPath, 'utf-8')
    .split('
')
    .map(e => e?.trim())
    .map(e => e?.split(/:|\||\;/g))
    .filter(Boolean);

if (emailData.length < accounts.length) {
    console.log(chalk.yellow("Aviso: Há menos e-mails na lista do que SMTPs. Alguns SMTPs não serão testados."));
}

// 3. Preparar Conteúdo
let emailContent = readFileSync(contentPath, 'utf-8');

// Função para identificar provedores comuns (Prioridade no teste)
function getPriorityIndex(emails) {
    // Tenta achar um index que seja hotmail, gmail, yahoo, etc.
    const priorityDomains = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'live.com', 'uol.com.br', 'bol.com.br'];
    
    // Retorna um array de índices reordenado para priorizar esses domínios
    let indices = emails.map((_, index) => index);
    
    indices.sort((a, b) => {
        const emailA = emails[a][0].toLowerCase();
        const emailB = emails[b][0].toLowerCase();
        const isPriorityA = priorityDomains.some(d => emailA.includes(d));
        const isPriorityB = priorityDomains.some(d => emailB.includes(d));
        return (isPriorityB ? 1 : 0) - (isPriorityA ? 1 : 0);
    });
    
    return indices;
}

const sortedIndices = getPriorityIndex(emailData);
const validSMTPs = [];
const discardedSMTPs = [];

async function filterSMTPs() {
    console.log(chalk.blue(`
=== Testando ${accounts.length} SMTPs ===
`));

    // Pixel neutro para teste
    if (contentType === 'html' && !emailContent.includes('</body>')) {
        emailContent += '<img src="http://google.com/favicon.ico" width="1" height="1" style="display:none;">';
    }

    for (let i = 0; i < accounts.length; i++) {
        const smtpAccount = accounts[i];
        let [host, port, user, pass] = smtpAccount.map(s => s?.trim());
        
        if (!user || !pass) continue;

        let attempts = 0;
        let maxAttempts = 2; // Tenta até 2 e-mails diferentes se o erro for do destinatário
        let approved = false;
        let lastError = "";

        // Configurar Mailer uma única vez para este SMTP
        let controller = new Mailer({
            host,
            user,
            pass,
            accountName: config.mail_name || "Nexus Service",
            port: parseInt(port) || 587,
            replyTo: config.reply_to || user,
            email: config.email || user
        });

        process.stdout.write(`[${i+1}/${accounts.length}] Verificando SMTP: ${user} `);

        while (attempts < maxAttempts && !approved) {
            // Pega um e-mail diferente a cada tentativa se necessário
            const emailIndex = sortedIndices[(i + attempts) % sortedIndices.length]; 
            const [recipientEmail] = emailData[emailIndex];
            attempts++;

            try {
                if (attempts === 1) {
                    await controller.transporter.verify();
                }
                
                const subject = config.subject || "Teste de Conexão Segura";
                const { status, message } = await controller.Send(recipientEmail, { title: subject }, emailContent, contentType);

                if (status === 'success') {
                    approved = true;
                    process.stdout.write(JSON.stringify({ type: 'filter_output', data: 'APROVADO ✅' }) + '\n');
                    validSMTPs.push(smtpAccount.join(';'));
                } else if (status === 'fail_mailbox_full' || status === 'fail_invalid') {
                    lastError = message;
                    if (attempts < maxAttempts) {
                        process.stdout.write(JSON.stringify({ type: 'filter_output', data: `(Refazendo: ${message})` }) + '\n');
                        continue; 
                    }
                } else {
                    lastError = message;
                    process.stdout.write(JSON.stringify({ type: 'filter_output', data: `REPROVADO ❌ (${message})` }) + '\n');
                    break; // Erros de Spam, Auth ou Política descartam o SMTP direto
                }

            } catch (e) {
                lastError = e.message || "Erro de conexão";
                process.stdout.write(JSON.stringify({ type: 'filter_output', data: `ERRO ❌ (${lastError})` }) + '\n');
                break;
            }
        }

        if (!approved) {
            discardedSMTPs.push(`${smtpAccount.join(';')} | Motivo: ${lastError}`);
        }
        
        // Pequena pausa para não travar CPU
        await setTimeout(300); 
    }

    // Resultados
    console.log(chalk.yellow("
=== Resultado do Filtro ==="));
    console.log(chalk.green(`SMTPs Aprovados: ${validSMTPs.length}`));
    console.log(chalk.red(`SMTPs Reprovados: ${discardedSMTPs.length}`));

    // Salvar
    if (validSMTPs.length > 0) {
        // Backup do antigo
        if (existsSync(smtpsPath)) {
            writeFileSync(smtpsPath + '.bak', readFileSync(smtpsPath));
        }
        
        // Salvar apenas os bons no arquivo principal
        writeFileSync(smtpsPath, validSMTPs.join('
'));
        console.log(chalk.cyan(`
Arquivo bin/contas ATUALIZADO com ${validSMTPs.length} SMTPs válidos.`));
    } else {
        console.log(chalk.red("
Nenhum SMTP passou no teste. O arquivo original foi mantido."));
    }

    // Log dos reprovados
    if (discardedSMTPs.length > 0) {
        writeFileSync('smtps_discarded.txt', discardedSMTPs.join('
'));
        console.log("Lista de reprovados salva em smtps_discarded.txt");
    }

    process.exit(0);
}

filterSMTPs();
