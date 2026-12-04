import express from 'express';
import { spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import http from 'http';
import https from 'https';
import { WebSocketServer, WebSocket } from 'ws';
import fetch from 'node-fetch';
import os from 'os';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { readFileSync } from 'fs';
import geoip from 'geoip-lite';
import { UAParser } from 'ua-parser-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

app.use(express.static(path.join(__dirname, '..')));
app.use(express.json({ limit: '50mb' }));
app.use(express.text({ limit: '50mb' }));

async function getMachineId() {
  const hostname = os.hostname();
  const networkInterfaces = os.networkInterfaces();
  let mac = '';
  for (const [key, interfaces] of Object.entries(networkInterfaces)) {
    for (const iface of interfaces) {
      if (!iface.internal && iface.mac) {
        mac = iface.mac;
        break;
      }
    }
    if (mac) break;
  }
  const id = crypto.createHash('sha256').update(hostname + mac).digest('hex');
  return { hostname, id };
}

let isSenderRunning = false;
let senderProcess = null;
let smtpCheckerProcess = null;
let emailStatus = {
    total_sent: 0,
    total_opened: 0,
    total_clicks: 0,
    emails: []
};

const REPORTS_FILE = path.join(__dirname, '..', 'reports.json');
const CONFIG_FILE = path.join(__dirname, '..', 'config.json');
const CLOUD_HISTORY_FILE = path.join(__dirname, '..', 'cloud_search_history.json');

async function loadJSON(file) { try { return JSON.parse(await fs.readFile(file, 'utf-8')); } catch (e) { return []; } }

async function saveReport(report) {
    const reports = await loadJSON(REPORTS_FILE);
    reports.unshift(report);
    await fs.writeFile(REPORTS_FILE, JSON.stringify(reports.slice(0, 50), null, 2));
}

let server;
try {
    const sslOptions = {
        key: readFileSync(path.join(__dirname, '..', 'key.pem')),
        cert: readFileSync(path.join(__dirname, '..', 'cert.pem'))
    };
    server = https.createServer(sslOptions, app);
} catch (err) {
    server = http.createServer(app);
}

const wss = new WebSocketServer({ server });
function sendToAll(msg) {
    wss.clients.forEach(c => { if (c.readyState === WebSocket.OPEN) c.send(JSON.stringify(msg)); });
}

app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'monitoring.html')));

// --- RASTREAMENTO DE CLIQUE (/c) ---
app.get('/c', async (req, res) => {
    const { id, e } = req.query;
    if (id && e) {
        const email = Buffer.from(e, 'base64').toString();
        emailStatus.total_clicks++;
        sendToAll({ type: 'email_clicked', recipient: email, senderId: id, timestamp: new Date().toISOString() });
    }
    res.redirect("https://r.portal2.meumeidigital.com.br/mk/cl/f/sh/WCPzyXJTZ6uveKCvoOqNnjbUgkycY3Fu/YJyBrM7Y1HBa");
});

// --- RASTREAMENTO DE PIXEL (/t.png) ---
app.get('/t.png', async (req, res) => {
    const { id, e } = req.query;
    if (id && e) {
        const email = Buffer.from(e, 'base64').toString();
        emailStatus.total_opened++;
        const log = { recipient: email, status: 'opened', opened_at: new Date().toISOString(), senderId: id };
        emailStatus.emails.push(log);
        sendToAll({ type: 'email_opened', ...log });
        
        const reports = await loadJSON(REPORTS_FILE);
        const report = reports.find(r => r.id === id);
        if (report) {
            if (!report.opened_details) report.opened_details = [];
            report.opened_details.push(log);
            report.stats.opened = report.opened_details.length;
            await fs.writeFile(REPORTS_FILE, JSON.stringify(reports, null, 2));
        }
    }
    const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    res.writeHead(200, { 'Content-Type': 'image/png', 'X-Nexus-ID': id || 'none', 'Cache-Control': 'no-cache' });
    res.end(pixel);
});

// --- STATUS E DASHBOARD ---
app.get('/status', async (req, res) => {
    try {
        const statuses = [
            { file: 'success.txt', status: 'Enviado', type: 'sent' },
            { file: 'fail_spam.txt', status: 'Spam', type: 'failed' },
            { file: 'fail_policy.txt', status: 'Limite', type: 'failed' },
            { file: 'die.txt', status: 'Dead', type: 'failed' }
        ];
        let all = [];
        for (const s of statuses) {
            const content = await fs.readFile(path.join(__dirname, '..', s.file), 'utf-8').catch(() => '');
            if (!content) continue;
            all = all.concat(content.split('\n').filter(Boolean).map(l => {
                const p = l.split(' | ');
                return { recipient: p[0], status: s.status, smtpUser: p[1], timestamp: p[3], type: s.type };
            }));
        }
        const opened = emailStatus.emails.map(e => ({ recipient: e.recipient, status: 'Lido (Aberto)', type: 'opened', timestamp: e.opened_at, smtpUser: e.senderId }));
        all = all.concat(opened);
        res.json({ total_sent: all.filter(x => x.type !== 'failed').length, total_opened: emailStatus.total_opened, total_clicks: emailStatus.total_clicks, emails: all, isSenderRunning });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/reports', async (req, res) => res.json(await loadJSON(REPORTS_FILE)));

// --- ROTAS DE CONFIGURAÇÃO (FIX 404) ---
app.get('/get-config', async (req, res) => res.json(await loadJSON(CONFIG_FILE)));
app.get('/get-smtp-list', async (req, res) => res.send(await fs.readFile(path.join(__dirname, '..', 'bin', 'contas'), 'utf-8').catch(() => '')));
app.get('/get-api-key', async (req, res) => { const c = await loadJSON(CONFIG_FILE); res.json({ apiKey: c.gemini_api_key || '' }); });
app.get('/get-reply-to', async (req, res) => { const c = await loadJSON(CONFIG_FILE); res.json({ replyTo: c.reply_to || '' }); });
app.get('/get-cloud-search-history', async (req, res) => res.json(await loadJSON(CLOUD_HISTORY_FILE)));

// --- CONTROLE DE ENVIO ---
app.post('/start-sender', async (req, res) => {
    if (isSenderRunning) return res.status(400).send('Running');
    isSenderRunning = true;
    const { list, content, contentType } = req.body;
    const senderId = `sender_${Date.now()}`;
    const recipientsPath = path.join(__dirname, '..', `${senderId}_recipients.tmp`);
    const contentPath = path.join(__dirname, '..', `${senderId}_content.tmp`);
    try {
        await fs.writeFile(recipientsPath, list);
        await fs.writeFile(contentPath, content);
        senderProcess = spawn('node', ['./src/work.js', recipientsPath, 'none', contentPath, contentType, senderId]);
        senderProcess.on('close', () => { isSenderRunning = false; });
        res.send('Started');
    } catch (e) { isSenderRunning = false; res.status(500).send(e.message); }
});

app.post('/terminate-sender', (req, res) => { if(senderProcess) { senderProcess.kill(); senderProcess = null; isSenderRunning = false; res.send('Terminated'); } else res.status(404).send('Not running'); });
app.post('/clear-sent-emails', async (req, res) => { try { await fs.unlink(path.join(__dirname, '..', 'success.txt')); res.send('Cleared'); } catch (e) { res.send('Empty'); } });
app.post('/clear-failed-emails', async (req, res) => { try { await fs.unlink(path.join(__dirname, '..', 'fail.txt')); res.send('Cleared'); } catch (e) { res.send('Empty'); } });

server.listen(port, '0.0.0.0', () => console.log(`✅ Server online on port ${port}`));
