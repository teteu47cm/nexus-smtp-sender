const { readFileSync, appendFileSync, existsSync } = require('node:fs');
const { setTimeout } = require('node:timers/promises');
const chalk = require('chalk');
const { Mailer } = require('./core/mailer');
const config = require('../config.json');

// Parâmetros vindos do server.mjs
// argv[2] = recipientsPath, argv[3] = smtpsPath, argv[4] = contentPath, argv[5] = contentType, argv[6] = senderId
const listPath = process.argv[2];
const smtpsPath = process.argv[3];
const contentPath = process.argv[4];
const contentType = process.argv[5] || 'html';
const senderId = process.argv[6] || `envio_${Date.now()}`;

if (!listPath || !existsSync(listPath)) {
    console.log(chalk.red("Erro: Arquivo de destinatários não encontrado."));
    process.exit(1);
}

// Carrega o conteúdo customizado do painel se existir
let customContent = null;
if (contentPath && existsSync(contentPath)) {
    customContent = readFileSync(contentPath, 'utf-8');
}

// Configurações de Cooldown e Retentativa
const COOLDOWN_TIME = 3 * 60 * 1000; // 3 minutos de descanso (mais agressivo)
const MAX_RETRIES_PER_EMAIL = 2;

let smtpPool = [];
let deadSmtps = new Set();
let cooldownSmtps = new Map();

let stats = {
    error: 0,
    success: 0,
    total: 0
};

/**
 * Carrega SMTPs do arquivo fornecido pelo servidor
 */
async function loadSmtpPool() {
    try {
        const fileToRead = (smtpsPath && existsSync(smtpsPath)) ? smtpsPath : './bin/contas';
        const raw = readFileSync(fileToRead, 'utf-8').split('\n').filter(Boolean);
        
        for (const line of raw) {
            const parts = line.split(/:|\||;/g).map(p => p.trim());
            if (parts.length >= 4) {
                const [host, port, user, pass] = parts;
                const id = `${host}:${user}`;
                
                if (deadSmtps.has(id)) continue;

                const mailer = new Mailer({
                    host, port, user, pass,
                    accountName: config.mail_name,
                    replyTo: config.reply_to || config.email,
                    email: config.email || user
                });

                smtpPool.push({ id, host, user, mailer, lastUsed: 0 });
            }
        }
        console.log(chalk.cyan(`[SYSTEM] Pool carregado: ${smtpPool.length} SMTPs prontos para rotação.`));
    } catch (e) {
        console.error("Erro ao carregar pool:", e.message);
        process.exit(1);
    }
}

function getNextSmtp() {
    const now = Date.now();
    const available = smtpPool.filter(s => {
        if (deadSmtps.has(s.id)) return false;
        if (cooldownSmtps.has(s.id)) {
            if (now > cooldownSmtps.get(s.id)) {
                cooldownSmtps.delete(s.id);
                return true;
            }
            return false;
        }
        return true;
    });

    if (available.length === 0) return null;
    available.sort((a, b) => a.lastUsed - b.lastUsed);
    const selected = available[0];
    selected.lastUsed = now;
    return selected;
}

async function run(recipientLine) {
    const parts = recipientLine.filter(p => p && p.trim() !== "");
    let email = parts.find(p => p.includes('@'));

    if (!email) {
        stats.error++;
        return;
    }

    let sent = false;
    let retries = 0;

    while (!sent && retries < MAX_RETRIES_PER_EMAIL) {
        const smtp = getNextSmtp();

        if (!smtp) {
            console.log(chalk.yellow("[WAIT] Todos os SMTPs em cooldown. Aguardando 15s..."));
            await setTimeout(15000);
            continue;
        }

        // Tenta enviar
        const { status, message, messageId } = await smtp.mailer.Send(email, {
            title: config.subject,
            email: email,
            doc: parts[1] || "N/A",
            name: parts[2] || "Cliente",
            trackingId: senderId,
            content: customContent // Passa o conteúdo do painel
        });

        if (status === "success") {
            stats.success++;
            console.log(chalk.green(`[SUCCESS] ${email} via ${smtp.host}`));
            save("success", `${email} | ${smtp.user} | ${messageId} | ${new Date().toISOString()}`);
            sent = true;
        } else {
            const msg = message.toLowerCase();
            
            // Classificação inteligente de erros para o Dashboard
            if (msg.includes("auth") || msg.includes("relay access denied") || msg.includes("bad credentials")) {
                console.log(chalk.red(`[DEAD] SMTP ${smtp.host} removido.`));
                deadSmtps.add(smtp.id);
                save("reject", `${email} | ${message} | ${smtp.user} | ${new Date().toISOString()}`);
            } else if (msg.includes("limit") || msg.includes("too many") || msg.includes("deferred")) {
                console.log(chalk.yellow(`[COOLDOWN] SMTP ${smtp.host} em pausa.`));
                cooldownSmtps.set(smtp.id, Date.now() + COOLDOWN_TIME);
                save("fail_policy", `${email} | ${message} | ${smtp.user} | ${new Date().toISOString()}`);
            } else if (msg.includes("spam") || msg.includes("blocked") || msg.includes("blacklist")) {
                console.log(chalk.magenta(`[SPAM] Bloqueio de conteúdo no ${smtp.host}`));
                save("fail_spam", `${email} | ${message} | ${smtp.user} | ${new Date().toISOString()}`);
            } else {
                console.log(chalk.gray(`[FAIL] ${email}: ${message}`));
                save("fail", `${email} | ${message} | ${smtp.user} | ${new Date().toISOString()}`);
            }
            
            retries++;
            if (retries >= MAX_RETRIES_PER_EMAIL) {
                stats.error++;
            }
        }
    }
}

async function start() {
    await loadSmtpPool();

    const data = readFileSync(listPath, 'utf-8')
        .split('\n')
        .map(e => e?.trim())
        .map(e => e?.split(/:|\||;/g))
        .filter(Boolean);

    stats.total = data.length;
    console.log(chalk.blue(`[START] Iniciando envio ID: ${senderId} para ${stats.total} contatos.`));

    for (const line of data) {
        await run(line);
        await setTimeout(50); // Delay mínimo para estabilidade
    }

    console.log(chalk.cyan(`\n[FINISH] Envio ${senderId} concluído. OK: ${stats.success} | FAIL: ${stats.error}`));
    process.exit(0);
}

function save(name, data) {
    if (!name.endsWith('.txt')) name += ".txt";
    appendFileSync("./" + name, data + '\n');
}

start();
