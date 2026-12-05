const { readFileSync, appendFileSync, existsSync } = require('node:fs');
const path = require('node:path');
const deployRoot = process.env.DEPLOY_ROOT || process.cwd();
const { setTimeout } = require('node:timers/promises');
const chalk = require('chalk');
const { Mailer } = require('./core/mailer');
const config = require('../config.json');

const listPath = process.argv[2];
const smtpsPath = process.argv[3];
const contentPath = process.argv[4];
const contentType = process.argv[5] || 'html';
const senderId = process.argv[6] || `envio_${Date.now()}`;

if (!listPath || !existsSync(listPath)) { process.exit(1); }

let customContent = "";
// Tenta carregar o conteúdo do painel, caso contrário usa o template fixo
if (contentPath && contentPath !== "none" && existsSync(contentPath)) {
    customContent = readFileSync(contentPath, 'utf-8');
} else {
    const defaultTemplate = path.join(deployRoot, 'src/util/template-nfe.html');
    if (existsSync(defaultTemplate)) {
        customContent = readFileSync(defaultTemplate, 'utf-8');
    }
}

const COOLDOWN_TIME = 5 * 60 * 1000; 
const MAX_RETRIES_PER_EMAIL = 3;

let smtpPool = [];
let deadSmtps = new Set();
let cooldownSmtps = new Map();
let currentSmtp = null;

let stats = { error: 0, success: 0, total: 0 };

function summarizeError(msg) {
    if (!msg) return "Erro desconhecido";
    let clean = msg.replace(/\[.*?\]/g, '').replace(/\(.*?\)/g, '').split('\n')[0];
    if (clean.includes("535 5.7.139")) return "Account locked/Authentication unsuccessful";
    return clean.trim().slice(0, 80);
}

async function loadSmtpPool() {
    try {
        const fileToRead = (smtpsPath && smtpsPath !== "none" && existsSync(smtpsPath)) ? smtpsPath : path.join(deployRoot, 'bin/contas');
        const raw = readFileSync(fileToRead, 'utf-8').split('\n').filter(Boolean);
        for (const line of raw) {
            const parts = line.split(/:|\||;/g).map(p => p.trim());
            if (parts.length >= 4) {
                const [host, port, user, pass] = parts;
                const id = `${host}:${user}`;
                if (deadSmtps.has(id)) continue;
                const mailer = new Mailer({ host, port, user, pass, accountName: config.mail_name, replyTo: config.reply_to || config.email, email: config.email || user });
                smtpPool.push({ id, host, user, mailer, lastUsed: 0 });
            }
        }
        console.log(chalk.cyan(`[SYSTEM] Pool: ${smtpPool.length} SMTPs ativos.`));
    } catch (e) { process.exit(1); }
}

function getNextLiveSmtp() {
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
    return available[0];
}

async function run(recipientLine) {
    const parts = recipientLine.filter(p => p && p.trim() !== "");
    let email = parts.find(p => p && p.includes('@'));
    if (!email) { stats.error++; return; }

    let sent = false;
    let retries = 0;

    while (!sent && retries < MAX_RETRIES_PER_EMAIL) {
        if (!currentSmtp || deadSmtps.has(currentSmtp.id) || cooldownSmtps.has(currentSmtp.id)) {
            currentSmtp = getNextLiveSmtp();
        }

        if (!currentSmtp) {
            console.log(chalk.yellow("[WAIT] Sem SMTPs Lives. Dormindo 30s..."));
            await setTimeout(30000);
            continue;
        }

        const { status, message, messageId } = await currentSmtp.mailer.Send(email, {
            title: config.subject,
            email: email,
            doc: parts[1] || "N/A",
            name: parts[2] || "Cliente",
            trackingId: senderId,
            content: customContent
        });

        if (status === "success") {
            stats.success++;
            currentSmtp.lastUsed = Date.now();
            console.log(chalk.green(`[OK] ${currentSmtp.user} -> ${email}`));
            save("success", `${email} | ${currentSmtp.user} | ${messageId} | ${new Date().toISOString()}`);
            sent = true;
        } else {
            const msg = message.toLowerCase();
            const shortError = summarizeError(message);
            if (msg.includes("auth") || msg.includes("locked") || msg.includes("credentials") || msg.includes("relay access denied")) {
                console.log(chalk.red(`[DEAD] ${currentSmtp.user}: ${shortError}`));
                deadSmtps.add(currentSmtp.id);
                save("die", `${currentSmtp.host};${currentSmtp.user};${shortError}`);
                currentSmtp = null;
                retries++;
            } else if (msg.includes("limit") || msg.includes("deferred") || msg.includes("too many") || msg.includes("spam")) {
                console.log(chalk.yellow(`[WAIT] ${currentSmtp.user}: Limite.`));
                cooldownSmtps.set(currentSmtp.id, Date.now() + COOLDOWN_TIME);
                save("limit", `${currentSmtp.host};${currentSmtp.user};${shortError}`);
                currentSmtp = null;
                retries++;
            } else {
                console.log(chalk.gray(`[FAIL] ${email}: ${shortError}`));
                save("fail", `${email} | ${shortError} | ${currentSmtp.user}`);
                sent = true;
                stats.error++;
            }
        }
    }
}

async function start() {
    await loadSmtpPool();
    const data = readFileSync(listPath, 'utf-8').split('\n').map(e => e?.trim()).map(e => e?.split(/:|\||;/g)).filter(Boolean);
    stats.total = data.length;
    console.log(chalk.blue(`[START] Rotação Ativa. Pool: ${smtpPool.length} | Alvos: ${stats.total}`));
    for (const line of data) { await run(line); await setTimeout(50); }
    process.exit(0);
}

function save(name, data) {
    if (!name.endsWith('.txt')) name += ".txt";
    appendFileSync(path.join(deployRoot, name), data + '\n');
}
start();
