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

// Variables for sender process status
let isSenderRunning = false;
let senderProcess = null;
let smtpCheckerProcess = null;
let emailStatus = {
    total_sent: 0,
    total_opened: 0,
    emails: []
};

const REPORTS_FILE = path.join(__dirname, '..', 'reports.json');

async function loadReports() {
    try {
        const content = await fs.readFile(REPORTS_FILE, 'utf-8');
        return JSON.parse(content);
    } catch (e) {
        return [];
    }
}

async function saveReport(report) {
    const reports = await loadReports();
    reports.unshift(report);
    await fs.writeFile(REPORTS_FILE, JSON.stringify(reports.slice(0, 50), null, 2));
}

// SSL Configuration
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

function sendToAllClients(message) {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(message));
        }
    });
}

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'monitoring.html'));
});

// Pixel de Rastreamento
app.get('/t.png', async (req, res) => {
    const { id, e } = req.query;
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const geoIp = ip === '::1' || ip === '127.0.0.1' ? '8.8.8.8' : ip;
    const geo = geoip.lookup(geoIp) || { city: 'Desconhecida', region: '??' };
    const parser = new UAParser(req.headers['user-agent']);
    const device = `${parser.getOS().name || 'Desconhecido'} (${parser.getDevice().model || 'PC'})`;

    if (id && e) {
        const email = Buffer.from(e, 'base64').toString();
        const timestamp = new Date().toISOString();
        emailStatus.total_opened++;
        const openLog = {
            recipient: email,
            status: 'opened',
            opened_at: timestamp,
            senderId: id,
            ip: ip,
            location: `${geo.city} - ${geo.region}`,
            device: device
        };
        emailStatus.emails.push(openLog);
        
        const reports = await loadReports();
        const report = reports.find(r => r.id === id);
        if (report) {
            if (!report.opened_details) report.opened_details = [];
            report.opened_details.push(openLog);
            report.stats.opened = report.opened_details.length;
            await fs.writeFile(REPORTS_FILE, JSON.stringify(reports, null, 2));
        }
        sendToAllClients({ type: 'email_opened', ...openLog });
    }

    const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': pixel.length, 'Cache-Control': 'no-cache' });
    res.end(pixel);
});

app.get('/reports', async (req, res) => {
    const reports = await loadReports();
    res.json(reports);
});

app.get('/status', async (req, res) => {
    try {
        const statuses = [
            { file: 'success.txt', status: 'Enviado', type: 'sent' },
            { file: 'fail_spam.txt', status: 'Spam/Bloqueio', type: 'failed' },
            { file: 'fail_policy.txt', status: 'Limite/Política', type: 'failed' },
            { file: 'die.txt', status: 'SMTP Morto', type: 'failed' },
            { file: 'fail.txt', status: 'Erro Crítico', type: 'failed' }
        ];

        let allEmails = [];
        for (const s of statuses) {
            const content = await fs.readFile(path.join(__dirname, '..', s.file), 'utf-8').catch(() => '');
            if (!content) continue;
            const details = content.split('\n').filter(Boolean).map(line => {
                const parts = line.split(' | ');
                return {
                    recipient: parts[0] || 'N/A',
                    status: s.status,
                    smtpUser: parts[1] || 'N/A',
                    timestamp: parts[3] || 'N/A',
                    type: s.type
                };
            });
            allEmails = allEmails.concat(details);
        }

        const openedDetails = emailStatus.emails.map(e => ({
            recipient: e.recipient,
            status: 'Lido (Aberto)',
            type: 'opened',
            timestamp: e.opened_at,
            smtpUser: e.senderId
        }));
        allEmails = allEmails.concat(openedDetails);

        res.json({
            total_sent: allEmails.filter(e => e.type === 'sent' || e.type === 'opened').length,
            total_failed: allEmails.filter(e => e.type === 'failed').length,
            total_opened: emailStatus.total_opened,
            emails: allEmails,
            isSenderRunning: isSenderRunning
        });
    } catch (error) {
        res.status(500).json({ message: 'Error', error: error.message });
    }
});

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

// Config endpoints
app.get('/get-config', async (req, res) => {
    const config = await fs.readFile(path.join(__dirname, '..', 'config.json'), 'utf-8');
    res.json(JSON.parse(config));
});

app.get('/get-format', async (req, res) => {
    const format = await fs.readFile(path.join(__dirname, 'util', 'template-nfe.html'), 'utf-8');
    res.send(format);
});

app.post('/check-smtp', async (req, res) => {
    const { credentials } = req.body;
    const tempFile = `temp_check_${Date.now()}.txt`;
    await fs.writeFile(path.join(__dirname, '..', tempFile), credentials.join('\n'));
    smtpCheckerProcess = spawn('node', ['./smtp-checker.js', tempFile, '--from-server']);
    
    smtpCheckerProcess.stdout.on('data', (data) => {
        try { sendToAllClients(JSON.parse(data.toString())); } catch (e) {}
    });
    
    res.send('Testing');
});

server.listen(port, '0.0.0.0', () => {
    console.log(`✅ Server online on port ${port}`);
});
