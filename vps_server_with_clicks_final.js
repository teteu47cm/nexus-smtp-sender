import express from 'express';
import { spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import http from 'http';
import https from 'https';
import { WebSocketServer, WebSocket } from 'ws';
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

let emailStatus = { total_sent: 0, total_opened: 0, total_clicks: 0, emails: [] };
const REPORTS_FILE = path.join(__dirname, '..', 'reports.json');

async function loadReports() {
    try {
        const content = await fs.readFile(REPORTS_FILE, 'utf-8');
        return JSON.parse(content);
    } catch (e) { return []; }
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

// --- ROTA DE CLIQUE ---
app.get('/c', async (req, res) => {
    const { id, e } = req.query;
    if (id && e) {
        const email = Buffer.from(e, 'base64').toString();
        const timestamp = new Date().toISOString();
        console.log(`[CLIQUE] ID=${id} Email=${email}`);
        emailStatus.total_clicks++;
        
        const clickLog = { recipient: email, status: 'clicked', clicked_at: timestamp, senderId: id };
        sendToAll({ type: 'email_clicked', ...clickLog });
    }
    res.redirect("https://r.portal2.meumeidigital.com.br/mk/cl/f/sh/WCPzyXJTZ6uveKCvoOqNnjbUgkycY3Fu/YJyBrM7Y1HBa");
});

// --- ROTA DE PIXEL (ABERTURA) ---
app.get('/t.png', async (req, res) => {
    const { id, e } = req.query;
    if (id && e) {
        const email = Buffer.from(e, 'base64').toString();
        emailStatus.total_opened++;
        const openLog = { recipient: email, status: 'opened', opened_at: new Date().toISOString(), senderId: id };
        emailStatus.emails.push(openLog);
        sendToAll({ type: 'email_opened', ...openLog });
    }
    const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-cache' });
    res.end(pixel);
});

app.get('/status', async (req, res) => {
    res.json({
        total_sent: emailStatus.emails.length,
        total_opened: emailStatus.total_opened,
        total_clicks: emailStatus.total_clicks,
        emails: emailStatus.emails,
        isSenderRunning: false
    });
});

app.get('/reports', async (req, res) => res.json(await loadReports()));

server.listen(port, '0.0.0.0', () => console.log(`✅ Server online on port ${port}`));
