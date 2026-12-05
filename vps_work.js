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

if (!listPath || !existsSync(listPath)) {
    process.exit(1);
}

let customContent = null;
if (contentPath && existsSync(contentPath)) {
    customContent = readFileSync(contentPath, 'utf-8');
}

const COOLDOWN_TIME = 3 * 60 * 1000; 
const MAX_RETRIES_PER_EMAIL = 2;

let smtpPool = [];
let deadSmtps = new Set();
let cooldownSmtps = new Map();

let stats = { error: 0, success: 0, total: 0 };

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
                const mailer = new Mailer({ host, port, user, pass, accountName: config.mail_name, replyTo: config.reply_to || config.email, email: config.email || user });
                smtpPool.push({ id, host, user, mailer, lastUsed: 0 });
            }
        }
        console.log(chalk.cyan(`[SYSTEM] Pool carregado: ${smtpPool.length} SMTPs.`));
    } catch (e) {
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
    if (!email) { stats.error++; return; }
    let sent = false; let retries = 0;
    while (!sent && retries < MAX_RETRIES_PER_EMAIL) {
        const smtp = getNextSmtp();
        if (!smtp) { await setTimeout(15000); continue; }
        const { status, message, messageId } = await smtp.mailer.Send(email, { title: config.subject, email: email, doc: parts[1] || "N/A", name: parts[2] || "Cliente", trackingId: senderId, content: customContent });
        if (status === "success") {
            stats.success++;
            console.log(chalk.green(`[SUCCESS] ${email} via ${smtp.host}`));
            save("success", `${email} | ${smtp.user} | ${messageId} | ${new Date().toISOString()}`);
            sent = true;
        } else {
            const msg = message.toLowerCase();
            if (msg.includes("auth") || msg.includes("relay access denied") || msg.includes("bad credentials")) {
                deadSmtps.add(smtp.id);
                save("reject", `${email} | ${message} | ${smtp.user} | ${new Date().toISOString()}`);
            } else if (msg.includes("limit") || msg.includes("too many") || msg.includes("deferred")) {
                cooldownSmtps.set(smtp.id, Date.now() + COOLDOWN_TIME);
                save("fail_policy", `${email} | ${message} | ${smtp.user} | ${new Date().toISOString()}`);
            } else if (msg.includes("spam") || msg.includes("blocked") || msg.includes("blacklist")) {
                save("fail_spam", `${email} | ${message} | ${smtp.user} | ${new Date().toISOString()}`);
            } else {
                save("fail", `${email} | ${message} | ${smtp.user} | ${new Date().toISOString()}`);
            }
            retries++;
            if (retries >= MAX_RETRIES_PER_EMAIL) stats.error++;
        }
    }
}

async function start() {
    await loadSmtpPool();
    const data = readFileSync(listPath, 'utf-8').split('\n').map(e => e?.trim()).map(e => e?.split(/:|\||;/g)).filter(Boolean);
    stats.total = data.length;
    for (const line of data) { await run(line); await setTimeout(50); }
    process.exit(0);
}

function save(name, data) {
    if (!name.endsWith('.txt')) name += ".txt";
    appendFileSync(path.join(deployRoot, name), data + '\n');
}
start();
