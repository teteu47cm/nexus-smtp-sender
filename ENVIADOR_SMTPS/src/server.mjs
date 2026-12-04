import express from 'express';
import { spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import fetch from 'node-fetch';
import os from 'os';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

// Servir arquivos estáticos (logo.png, etc) da raiz
app.use(express.static(path.join(__dirname, '..')));

// In-memory store for authorized machine IDs
const authorizedMachineIds = new Set();
// For demonstration: Add the machine ID to authorized on first start if running locally for testing.
// In a real scenario, this would be managed via an admin interface or a database.

app.use(express.json({ limit: '50mb' }));
app.use(express.text({ limit: '50mb' }));

// ===========================================================
// 🧩 AUTHORIZATION LOGIC
// ===========================================================
// Generates a unique machine identifier (hash of hostname + MAC)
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
  const id = crypto.createHash("sha256").update(hostname + mac).digest("hex");
  return { hostname, id };
}

// Endpoint to handle authorization requests
app.post('/request-authorization', async (req, res) => {
    const { hostname, id } = req.body;

    if (!id || !hostname) {
        return res.status(400).json({ message: 'Hostname and ID are required.' });
    }

    console.log(`Received authorization request for ID: ${id} (Hostname: ${hostname})`);

    // For demonstration purposes, we auto-approve.
    // In a real-world application, you would store these requests and require manual approval.
    if (!authorizedMachineIds.has(id)) {
        authorizedMachineIds.add(id);
        console.log(`Machine ID ${id} automatically authorized.`);
        // Optionally, you could save this to a persistent store here.
    }

    res.status(200).json({ message: 'Authorization request received. If approved, the server will start.' });
});

// Endpoint to check approval status
app.get('/check-approval-status', (req, res) => {
    const { id } = req.query;
    if (!id) {
        return res.status(400).json({ approved: false, message: 'Machine ID is required.' });
    }

    const isApproved = authorizedMachineIds.has(id);
    console.log(`Checking approval for ID: ${id} - Status: ${isApproved}`);
    res.json({ approved: isApproved });
});

// Function to verify authorization before starting the server
async function verificarAutorizacao() {
    const { hostname, id } = await getMachineId();
    console.log("🔍 Verificando status de autorização...");

    while (true) {
        try {
            // 1. Check status locally
            const response = await fetch(`http://localhost:3000/check-approval-status?id=${id}`);
            const data = await response.json();

            if (data.approved) {
                console.log("🎉 Aprovado! Iniciando o servidor do cliente...");
                return true;
            }

            // 2. If not approved, send a request to authorize
            console.log("⚠️ Not authorized. Sending authorization request...");
            await fetch('http://localhost:3000/request-authorization', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ hostname, id })
            });
            console.log("✅ Request sent. Waiting for authorization...");

        } catch (error) {
            console.error("... Failed to connect to authorization server, retrying in 10s", error.message);
        }
        // Wait 10 seconds before retrying
        await new Promise(resolve => setTimeout(resolve, 10000));
    }
}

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
    reports.unshift(report); // Adiciona no início
    await fs.writeFile(REPORTS_FILE, JSON.stringify(reports.slice(0, 50), null, 2)); // Mantém os últimos 50
}

// Pixel de Rastreamento
app.get('/t.png', async (req, res) => {
    const { id, e } = req.query; // id do envio e e-mail codificado
    if (id && e) {
        const email = Buffer.from(e, 'base64').toString();
        console.log(`[PIXEL] Email lido: ${email} no envio ${id}`);
        
        emailStatus.total_opened++;
        emailStatus.emails.push({
            recipient: email,
            status: 'opened',
            opened_at: new Date().toISOString(),
            senderId: id
        });

        // Atualizar relatório se existir
        const reports = await loadReports();
        const report = reports.find(r => r.id === id);
        if (report) {
            if (!report.opened_emails) report.opened_emails = [];
            if (!report.opened_emails.includes(email)) {
                report.opened_emails.push(email);
                report.stats.opened = report.opened_emails.length;
                await fs.writeFile(REPORTS_FILE, JSON.stringify(reports, null, 2));
            }
        }
        
        sendToAllClients({ type: 'email_opened', email, id });
    }

    // Retorna um pixel transparente de 1x1
    const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': pixel.length,
        'Cache-Control': 'no-cache, no-store, must-revalidate'
    });
    res.end(pixel);
});

app.get('/reports', async (req, res) => {
    const reports = await loadReports();
    res.json(reports);
});

// WebSocket setup
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

wss.on('connection', ws => {
    console.log('WebSocket client connected');
    ws.on('close', () => console.log('WebSocket client disconnected'));
});

function sendToAllClients(message) {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(message));
        }
    });
}

// Serve the dashboard
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'monitoring.html'));
});

// Status endpoint
app.get('/status', async (req, res) => {
    try {
        const statuses = [
            { file: 'success.txt', status: 'Enviado', type: 'sent' },
            { file: 'fail_spam.txt', status: 'Spam/Bloqueio', type: 'failed' },
            { file: 'fail_mailbox_full.txt', status: 'Caixa Cheia', type: 'failed' },
            { file: 'fail_invalid.txt', status: 'E-mail Inválido', type: 'failed' },
            { file: 'fail_policy.txt', status: 'Proibido pelo SMTP', type: 'failed' },
            { file: 'fail.txt', status: 'Erro Crítico', type: 'failed' },
            { file: 'reject.txt', status: 'Rejeitado', type: 'failed' }
        ];

        let allEmails = [];

        for (const s of statuses) {
            const content = await fs.readFile(path.join(__dirname, '..', s.file), 'utf-8').catch(() => '');
            if (!content) continue;

            const details = content.split('\n').filter(Boolean).map(line => {
                const parts = line.split(' | ');
                // Formato do sucesso: recipient | smtpUser | messageId | timestamp
                // Formato da falha: recipient | reason | smtpUser | timestamp
                if (s.file === 'success.txt') {
                    return {
                        recipient: parts[0] || 'N/A',
                        status: s.status,
                        smtpUser: parts[1] || 'N/A',
                        messageId: parts[2] || 'N/A',
                        timestamp: parts[3] || 'N/A',
                        proof: parts[4] || '250 OK (Confirmado)', // Captura o novo campo de resposta bruta
                        type: 'sent'
                    };
                } else {
                    return {
                        recipient: parts[0] || 'N/A',
                        reason: parts[1] || s.status, // Usa o motivo do arquivo ou o nome do status
                        status: s.status,
                        smtpUser: parts[2] || 'N/A',
                        timestamp: parts[3] || 'N/A',
                        type: 'failed'
                    };
                }
            });
            allEmails = allEmails.concat(details);
        }

        // Adicionar e-mails abertos (lidos)
        const openedDetails = emailStatus.emails.map(e => ({
            ...e,
            status: 'Lido (Aberto)',
            type: 'opened'
        }));

        allEmails = allEmails.concat(openedDetails);

        // Ordenação Prioritária:
        allEmails.sort((a, b) => {
            // 1. Data (Recentes primeiro)
            const dateA = new Date(a.timestamp);
            const dateB = new Date(b.timestamp);
            if (dateB - dateA !== 0) return dateB - dateA;

            // 2. Status (Agrupar por status)
            if (a.status < b.status) return -1;
            if (a.status > b.status) return 1;

            // 3. SMTP (Ordenar por usuário SMTP)
            if (a.smtpUser < b.smtpUser) return -1;
            if (a.smtpUser > b.smtpUser) return 1;
            
            return 0;
        });

        res.json({
            total_sent: allEmails.filter(e => e.type === 'sent' || e.type === 'opened').length,
            total_failed: allEmails.filter(e => e.type === 'failed').length,
            total_opened: emailStatus.total_opened,
            emails: allEmails,
            isSenderRunning: isSenderRunning
        });
    } catch (error) {
        console.error("Error getting sender status:", error);
        res.status(500).json({ message: 'Error getting sender status.', error: error.message });
    }
});

// Endpoint to start the sender
app.post('/start-sender', async (req, res) => {
    if (isSenderRunning) {
        return res.status(400).send('Sender is already running.');
    }
    isSenderRunning = true;

    const { list, content, contentType } = req.body;

    if (!list || !content || !contentType) {
        isSenderRunning = false;
        return res.status(400).send('Recipient list, content, and content type are required.');
    }

    let recipientsPath = null;
    let smtpsPath = null;
    let contentPath = null;
    let listContent = list;

    const senderId = `sender_${Date.now()}`;
    recipientsPath = path.join(__dirname, '..', `${senderId}_recipients.tmp`);
    smtpsPath = path.join(__dirname, '..', `${senderId}_smtps.tmp`);
    contentPath = path.join(__dirname, '..', `${senderId}_content.tmp`);

    try {
        // Handle recipients list
        if (list.includes('\n') || list.length > 255) {
            await fs.writeFile(recipientsPath, listContent);
        } else {
            try {
                listContent = await fs.readFile(path.join(__dirname, '..', list), 'utf-8');
                await fs.writeFile(recipientsPath, listContent);
            } catch (readError) {
                console.error(`Error reading recipients file '${list}':`, readError);
                isSenderRunning = false;
                return res.status(400).send(`Error reading recipient list: ${readError.message}`);
            }
        }

        if (!listContent.trim()) {
            isSenderRunning = false;
            return res.status(400).send('Recipient list is empty.');
        }

        // Handle email content
        await fs.writeFile(contentPath, content);

        // Handle SMTPs
        const smtpAccounts = await fs.readFile(path.join(__dirname, '..', 'bin', 'contas'), 'utf-8');
        if (!smtpAccounts.trim()) {
            await fs.unlink(recipientsPath);
            await fs.unlink(contentPath);
            isSenderRunning = false;
            return res.status(400).send('The bin/contas file is empty. Please add valid SMTPs.');
        }
        await fs.writeFile(smtpsPath, smtpAccounts);

        console.log(`Starting sender with recipient list.`);

        const currentSenderId = `envio_${Date.now()}`;
        
        // Relatório inicial
        const initialReport = {
            id: currentSenderId,
            timestamp: new Date().toISOString(),
            status: 'running',
            stats: { total: listContent.split('\n').filter(Boolean).length, success: 0, failed: 0, spam: 0, mailbox_full: 0, opened: 0 },
            lists: { success: [], failed: [], spam: [], mailbox_full: [] }
        };
        await saveReport(initialReport);

        // Start work.js with paths, contentType and senderId
        const args = ['./src/work.js', recipientsPath, smtpsPath, contentPath, contentType, currentSenderId];
        senderProcess = spawn('node', args);

        const cleanup = async (recipientsPath, smtpsPath, contentPath) => {
            try {
                if (recipientsPath && await fs.access(recipientsPath).then(() => true).catch(() => false)) {
                    await fs.unlink(recipientsPath);
                }
                if (smtpsPath && await fs.access(smtpsPath).then(() => true).catch(() => false)) {
                    await fs.unlink(smtpsPath);
                }
                if (contentPath && await fs.access(contentPath).then(() => true).catch(() => false)) {
                    await fs.unlink(contentPath);
                }
            } catch (err) {
                if (err.code !== 'ENOENT') {
                    console.error('Error cleaning up sender temporary files:', err);
                }
            }
        };

        senderProcess.stdout.on('data', (data) => {
            const message = data.toString().trim();
            sendToAllClients({ type: 'sender_output', data: message });
        });

        senderProcess.stderr.on('data', (data) => {
            const message = data.toString().trim();
            sendToAllClients({ type: 'sender_error', data: message });
        });

        senderProcess.on('close', async (code) => {
            const message = `Sender process (work.js) finished with code ${code}`;
            console.log(message);
            sendToAllClients({ type: 'sender_output', data: `\n${message}\n` });
            senderProcess = null;
            isSenderRunning = false;
            await cleanup(recipientsPath, smtpsPath, contentPath);
        });

        senderProcess.on('error', async (err) => {
            console.error('Failed to start work.js process:', err);
            senderProcess = null;
            isSenderRunning = false;
            await cleanup(recipientsPath, smtpsPath, contentPath);
            sendToAllClients({ type: 'sender_error', data: `CRITICAL ERROR: ${err.message}` });
        });

        res.send('Sender started successfully!');

    } catch (error) {
        console.error('Error in /start-sender endpoint:', error);
        isSenderRunning = false;
        await cleanup(recipientsPath, smtpsPath, contentPath);
        return res.status(500).send(`Internal server error: ${error.message}`);
    }
});

// Endpoint to start the Quality Filter
app.post('/start-filter', async (req, res) => {
    if (isSenderRunning) {
        return res.status(400).send('Cannot start filter while sender is running.');
    }
    
    // Check if filter is already running (reusing senderProcess variable or creating new logic?)
    // For simplicity, we lock it with isSenderRunning too, or create a new lock.
    // Let's create a temporary lock just for clarity.
    if (global.isFilterRunning) {
        return res.status(400).send('Filter is already running.');
    }

    const { list, content, contentType } = req.body;
    
    if (!list || !content || !contentType) {
        return res.status(400).send('Recipient list (for testing), content, and content type are required.');
    }

    global.isFilterRunning = true;

    // Use temporary files logic similar to sender
    const filterId = `filter_${Date.now()}`;
    const recipientsPath = path.join(__dirname, '..', `${filterId}_recipients.tmp`);
    const contentPath = path.join(__dirname, '..', `${filterId}_content.tmp`);

    try {
        // Save temporary files
        let listContent = list;
        // Logic to handle file path vs raw content
        if (!list.includes('\n') && list.length < 255) {
             try {
                listContent = await fs.readFile(path.join(__dirname, '..', list), 'utf-8');
            } catch (readError) {
                 global.isFilterRunning = false;
                 return res.status(400).send(`Error reading list file: ${readError.message}`);
            }
        }
        
        await fs.writeFile(recipientsPath, listContent);
        await fs.writeFile(contentPath, content);

        console.log("Starting SMTP Quality Filter...");
        
        // Spawn the filter process with absolute path
        const filterScriptPath = path.join(__dirname, 'filter.js');
        const filterProcess = spawn('node', [filterScriptPath, recipientsPath, contentPath, contentType]);

        filterProcess.stdout.on('data', (data) => {
            const message = data.toString().trim();
            try {
                const parsed = JSON.parse(message);
                if (parsed.type === 'filter_output') {
                    sendToAllClients(parsed);
                } else { // Handle other potential JSON messages from filter.js in the future
                    sendToAllClients({ type: 'filter_output_raw', data: message });
                }
            } catch (e) {
                // Not JSON, send as raw output
                sendToAllClients({ type: 'filter_output_raw', data: message });
            }
        });

        filterProcess.stderr.on('data', (data) => {
            const message = data.toString().trim();
            sendToAllClients({ type: 'filter_error', data: message });
        });

        filterProcess.on('close', async (code) => {
            console.log(`Filter process finished with code ${code}`);
            sendToAllClients({ type: 'filter_status', status: 'finished', code });
            global.isFilterRunning = false;
            
            // Cleanup
            try {
                await fs.unlink(recipientsPath);
                await fs.unlink(contentPath);
            } catch (e) {}
        });

        res.send('Quality Filter started! Check the logs/terminal for progress.');

    } catch (error) {
        console.error('Error starting filter:', error);
        global.isFilterRunning = false;
        res.status(500).send(`Error starting filter: ${error.message}`);
    }
});

// Endpoint to download sent emails (simulated)
app.get('/download-sent-emails', (req, res) => {
    const sentEmailsLog = emailStatus.emails
        .filter(e => e.status === 'sent' || e.status === 'opened')
        .map(e => `${e.recipient} - ${e.status} at ${e.opened_at || new Date()}`)
        .join('\n');
    res.setHeader('Content-Disposition', 'attachment; filename=sent_emails.log');
    res.setHeader('Content-Type', 'text/plain');
    res.send(sentEmailsLog || "No emails sent yet.");
});


// Config endpoints
app.get('/get-config', async (req, res) => {
    try {
        const config = await fs.readFile(path.join(__dirname, '..', 'config.json'), 'utf-8');
        res.json(JSON.parse(config));
    } catch (error) {
        res.status(500).send('Error reading config.json');
    }
});

app.post('/update-config', async (req, res) => {
    try {
        await fs.writeFile(path.join(__dirname, '..', 'config.json'), JSON.stringify(req.body, null, 2));
        res.send('Configuration saved!');
    } catch (error) {
        res.status(500).send('Error saving config.json');
    }
});

// Email format endpoints
app.get('/get-format', async (req, res) => {
    try {
        const format = await fs.readFile(path.join(__dirname, 'util', 'template-nfe.html'), 'utf-8');
        res.send(format);
    } catch (error) {
        res.status(500).send('Error reading template-nfe.html');
    }
});

app.post('/update-format', async (req, res) => {
    try {
        await fs.writeFile(path.join(__dirname, 'util', 'template-nfe.html'), req.body);
        res.send('Format saved!');
    } catch (error) {
        res.status(500).send('Error saving template-nfe.html');
    }
});

// SMTP list endpoints
app.get('/get-smtp-list', async (req, res) => {
    try {
        const smtpList = await fs.readFile(path.join(__dirname, '..', 'bin', 'contas'), 'utf-8');
        res.send(smtpList);
    } catch (error) {
        res.status(500).send('Error reading SMTP list.');
    }
});

app.post('/update-smtp-list', async (req, res) => {
    try {
        await fs.writeFile(path.join(__dirname, '..', 'bin', 'contas'), req.body);
        res.send('SMTP list saved!');
    } catch (error) {
        res.status(500).send('Error saving SMTP list.');
    }
});

// Endpoint to check SMTPs
app.post('/check-smtp', async (req, res) => {
    let listContent = req.body.credentials;

    if (!listContent) {
        return res.status(400).send('Request body is empty. Please provide the list of emails.');
    }

    // Ensure listContent is an array of strings
    if (!Array.isArray(listContent)) {
        // If it's a string, try to parse it as JSON, otherwise treat as a single line
        try {
            listContent = JSON.parse(listContent);
            if (!Array.isArray(listContent)) {
                listContent = [String(listContent)];
            }
        } catch (e) {
            listContent = [String(listContent)];
        }
    }

    const formattedListContent = listContent.join('\n');

    const tempFileName = `temp_list_for_smtp_check_${Date.now()}.txt`;
    const tempFilePath = path.join(__dirname, '..', tempFileName);

    try {
        await fs.writeFile(tempFilePath, formattedListContent);

        let stdoutData = '';
        let stderrData = '';

        smtpCheckerProcess = spawn('node', [path.join(__dirname, '..', 'smtp-checker.js'), tempFilePath, '--from-server']);

        smtpCheckerProcess.stdout.on('data', (data) => {
            const message = data.toString().trim();
            console.log(`smtp-checker stdout: ${message}`);
            try {
                const parsed = JSON.parse(message);
                if (parsed.type === 'smtp_live' || parsed.type === 'smtp_summary' || parsed.type === 'smtp_die' || parsed.type === 'smtp_invalid') {
                    console.log(`Sending WebSocket message: ${JSON.stringify(parsed)}`);
                    sendToAllClients(parsed);
                } else {
                    sendToAllClients({ type: 'smtp_output', data: message });
                }
            } catch (e) {
                // Not JSON, send as raw output
                sendToAllClients({ type: 'smtp_output', data: message });
            }
        });

        smtpCheckerProcess.stderr.on('data', (data) => {
            const message = data.toString();
            console.error(`smtp-checker stderr: ${message}`);
            sendToAllClients({ type: 'smtp_error', data: message });
        });

        smtpCheckerProcess.on('close', async (code) => {
            console.log(`smtp-checker process finished with code ${code}`);
            sendToAllClients({ type: 'smtp_status', status: 'finished', code: code });
            // Clean up temporary file
            try {
                await fs.unlink(tempFilePath);
            } catch (err) {
                console.error('Error cleaning up temp file:', err);
            }
            res.status(200).send('SMTP test finished. Check dashboard for results.');
        });

        smtpCheckerProcess.on('error', (err) => {
            console.error('Failed to start smtp-checker process:', err);
            res.status(500).send('Error starting SMTP check process.');
        });

    } catch (error) {
        console.error('Error handling /check-smtp:', error);
        res.status(500).send('Internal server error while handling SMTP check.');
    }
});

const CLOUD_SEARCH_HISTORY_FILE = path.join(__dirname, '..', 'cloud_search_history.json');

async function loadCloudSearchHistory() {
    try {
        const historyContent = await fs.readFile(CLOUD_SEARCH_HISTORY_FILE, 'utf-8');
        return JSON.parse(historyContent);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return []; // File not found, return empty array
        }
        throw error;
    }
}

async function saveCloudSearchHistory(history) {
    await fs.writeFile(CLOUD_SEARCH_HISTORY_FILE, JSON.stringify(history, null, 2));
}

app.get('/proxy-cloud-logins', async (req, res) => {
    const { keyword, format } = req.query;
    if (!keyword) {
        return res.status(400).json({ error: true, message: 'Keyword not provided.' });
    }

    try {
        const apiUrl = `http://br1.bronxyshost.com:4283/apilog.php?buscar=${encodeURIComponent(keyword)}`;
        const response = await fetch(apiUrl, { timeout: 950000 });
        const raw = await response.text();
        console.log('Raw external response (preview):', raw ? raw.slice(0, 2000) : '<empty>');

        if (!response.ok) {
            console.error(`External API returned non-OK status: ${response.status} - ${raw}`);
            return res.status(response.status).json({
                error: true,
                message: 'External API error',
                status: response.status,
                body_preview: raw ? raw.slice(0, 2000) : null
            });
        }

        let data;
        try { data = JSON.parse(raw); } catch { data = raw; }

        const resultados = Array.isArray(data)
            ? data.map(d => (typeof d === 'string' ? d : d.resultado)).filter(Boolean)
            : (typeof data === 'string' ? data.split(/\r?\n/).filter(Boolean) : [String(data)]);

        console.log('Debug: Results content:', resultados);

        const emailSenhaRegex = /([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+.[A-Za-z]{2,}):([^ s:\\]{1,500})/g;
        const foundStrings = new Set();

        for (const linha of resultados) {
            let match;
            while ((match = emailSenhaRegex.exec(linha)) !== null) {
                console.log('Debug: Email-Password regex match:', match);
                foundStrings.add(`${match[1]}:${match[2]}`);
            }
        }

        console.log('Debug: foundStrings after initial regex:', foundStrings);

        if (foundStrings.size === 0) {
            console.log('Debug: Entering fallback block (foundStrings.size === 0)');
            for (const linha of resultados) {
                const parts = linha.split(':').map(p => p.trim()).filter(Boolean);
                // Check for url:user:pass format, where user is an email
                if (parts.length >= 2) {
                    const maybeEmail = parts[parts.length - 2]; // Second to last part as user
                    const maybePass = parts[parts.length - 1];  // Last part as pass
                    console.log('Debug: Fallback - line:', linha, 'parts:', parts, 'maybeEmail:', maybeEmail, 'maybePass:', maybePass);
                    if (/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+.[A-Za-z]{2,}/.test(maybeEmail)) {
                        console.log('Debug: Fallback - Valid email found:', `${maybeEmail}:${maybePass}`);
                        foundStrings.add(`${maybeEmail}:${maybePass}`);
                    }
                }
            }
        }

        console.log('Debug: final foundStrings:', foundStrings);

        const loginsArray = Array.from(foundStrings);

        let currentHistory = await loadCloudSearchHistory();
        const existingLogins = new Set(currentHistory.flatMap(entry => entry.logins));
        console.log('Debug: Existing logins in history:', existingLogins);

        const newUniqueLogins = loginsArray.filter(login => !existingLogins.has(login));
        console.log('Debug: New unique logins to add:', newUniqueLogins);

        if (newUniqueLogins.length > 0) {
            // Add new unique logins to the history
            currentHistory.push({
                timestamp: new Date().toISOString(),
                keyword: keyword,
                logins: newUniqueLogins
            });
            await saveCloudSearchHistory(currentHistory);

            wss.clients.forEach(c => {
                if (c.readyState === WebSocket.OPEN)
                    c.send(JSON.stringify({ type: 'cloud_logins_batch', data: newUniqueLogins }));
            });
        }

        if (format === 'plain') {
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.send(loginsArray.join('\n') || ''); // Send all found logins
        } else {
            res.json({ found: loginsArray.length, logins: loginsArray }); // Send all found logins
        }
    } catch (error) {
        console.error('Error in proxy (fetch or processing):', error);
        res.status(500).json({ error: true, message: 'Server error fetching cloud logins.', details: error.message });
    }
});

// Endpoint to get cloud search history
app.get('/get-cloud-search-history', async (req, res) => {
    try {
        const history = await loadCloudSearchHistory();
        res.status(200).json(history);
    } catch (error) {
        console.error("Error getting cloud search history:", error);
        res.status(500).json({ message: 'Internal server error getting cloud search history.', error: error.message });
    }
});

// Endpoint to delete an item from cloud search history
app.delete('/delete-cloud-search-history/:index', async (req, res) => {
    const { index } = req.params;

    try {
        let history = await loadCloudSearchHistory();

        if (index < 0 || index >= history.length) {
            return res.status(404).json({ message: 'History entry not found.' });
        }

        history.splice(index, 1); // Remove the item at the specified index
        await saveCloudSearchHistory(history);

        res.status(200).send('History item deleted successfully!');
    } catch (error) {
        console.error("Error deleting cloud search history item:", error);
        res.status(500).json({ message: 'Internal server error deleting cloud search history item.', error: error.message });
    }
});

// Endpoint to get Gemini API key
app.get('/get-api-key', async (req, res) => {
    try {
        const configPath = path.join(__dirname, '..', 'config.json');
        const configContent = await fs.readFile(configPath, 'utf-8');
        const config = JSON.parse(configContent);
        res.status(200).json({ apiKey: config.gemini_api_key || '' });
    } catch (error) {
        console.error("Error getting Gemini API key:", error);
        res.status(500).json({ message: 'Internal server error getting API key.', error: error.message });
    }
});

// Endpoint to update Gemini API key
app.post('/update-api-key', async (req, res) => {
    const { apiKey } = req.body;
    if (!apiKey) {
        return res.status(400).json({ message: 'API Key is required.' });
    }

    try {
        const configPath = path.join(__dirname, '..', 'config.json');
        const configContent = await fs.readFile(configPath, 'utf-8');
        const config = JSON.parse(configContent);
        config.gemini_api_key = apiKey;
        await fs.writeFile(configPath, JSON.stringify(config, null, 2));
        res.status(200).send('API Key saved successfully!');
    } catch (error) {
        console.error("Error saving Gemini API key:", error);
        res.status(500).json({ message: 'Internal server error saving API key.', error: error.message });
    }
});

// Endpoint to get Reply-To address
app.get('/get-reply-to', async (req, res) => {
    try {
        const configPath = path.join(__dirname, '..', 'config.json');
        const configContent = await fs.readFile(configPath, 'utf-8');
        const config = JSON.parse(configContent);
        res.status(200).json({ replyTo: config.replyTo || '' });
    } catch (error) {
        console.error("Error getting Reply-To address:", error);
        res.status(500).json({ message: 'Internal server error getting Reply-To address.', error: error.message });
    }
});

// Endpoint to update Reply-To address
app.post('/update-reply-to', async (req, res) => {
    const { replyTo } = req.body;
    try {
        const configPath = path.join(__dirname, '..', 'config.json');
        const configContent = await fs.readFile(configPath, 'utf-8');
        const config = JSON.parse(configContent);
        config.replyTo = replyTo;
        await fs.writeFile(configPath, JSON.stringify(config, null, 2));
        res.status(200).send('Reply-To address saved successfully!');
    } catch (error) {
        console.error("Error saving Reply-To address:", error);
        res.status(500).json({ message: 'Internal server error saving Reply-To address.', error: error.message });
    }
});

// Endpoint to list and read files in src/util
app.get('/get-util-files', async (req, res) => {
    const utilDirPath = path.join(__dirname, 'util');
    try {
        const files = await fs.readdir(utilDirPath);
        const fileContents = {};
        for (const file of files) {
            const filePath = path.join(utilDirPath, file);
            const content = await fs.readFile(filePath, 'utf-8');
            fileContents[file] = content;
        }
        res.status(200).json(fileContents);
    } catch (error) {
        console.error("Error reading files in src/util:", error);
        res.status(500).json({ message: 'Error reading files from util directory.', error: error.message });
    }
});

// Endpoint to save files in src/util
app.post('/save-util-file', async (req, res) => {
    const { filename, content } = req.body;
    if (!filename || content === undefined) {
        return res.status(400).json({ message: 'Filename and content are required.' });
    }

    const utilDirPath = path.join(__dirname, 'util');
    const filePath = path.join(utilDirPath, filename);

    // Basic security: ensure the file path is within the util directory
    if (!filePath.startsWith(utilDirPath)) {
        return res.status(403).json({ message: 'Access denied: Invalid file path.' });
    }

    try {
        await fs.writeFile(filePath, content, 'utf-8');
        res.status(200).json({ message: `File '${filename}' saved successfully in src/util.` });
    } catch (error) {
        console.error(`Error saving file '${filename}' in src/util:`, error);
        res.status(500).json({ message: `Error saving file '${filename}'.`, error: error.message });
    }
});

// Endpoint to get Reply-To address
app.get('/get-reply-to', async (req, res) => {
    try {
        const configPath = path.join(__dirname, '..', 'config.json');
        const configContent = await fs.readFile(configPath, 'utf-8');
        const config = JSON.parse(configContent);
        res.status(200).json({ replyTo: config.replyTo || '' });
    } catch (error) {
        console.error("Error getting Reply-To address:", error);
        res.status(500).json({ message: 'Internal server error getting Reply-To address.', error: error.message });
    }
});

// Endpoint to update Reply-To address
app.post('/update-reply-to', async (req, res) => {
    const { replyTo } = req.body;
    if (replyTo === undefined) { // Allow empty string to clear replyTo
        return res.status(400).json({ message: 'Reply-To address is required.' });
    }

    try {
        const configPath = path.join(__dirname, '..', 'config.json');
        const configContent = await fs.readFile(configPath, 'utf-8');
        const config = JSON.parse(configContent);
        config.replyTo = replyTo;
        await fs.writeFile(configPath, JSON.stringify(config, null, 2));
        res.status(200).send('Reply-To address saved successfully!');
    } catch (error) {
        console.error("Error saving Reply-To address:", error);
        res.status(500).json({ message: 'Internal server error saving Reply-To address.', error: error.message });
    }
});

// Endpoint to generate template with AI
app.post('/generate-template', async (req, res) => {
    try {
        const configPath = path.join(__dirname, '..', 'config.json');
        const configContent = await fs.readFile(configPath, 'utf-8');
        const config = JSON.parse(configContent);
        const geminiApiKey = config.gemini_api_key;

        if (!geminiApiKey || geminiApiKey === 'YOUR_GEMINI_API_KEY') {
            return res.status(400).json({ error: 'Gemini API Key not configured. Please configure it in Settings.' });
        }

        const { history, prompt } = req.body;

        if (!prompt) {
            return res.status(400).json({ error: 'Prompt not provided.' });
        }

        const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key=${geminiApiKey}`;

        const requestBody = {
            contents: [
                ...history,
                {
                    role: "user",
                    parts: [{ text: prompt }]
                }
            ]
        };

        const geminiResponse = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        const geminiData = await geminiResponse.json();

        if (geminiData.candidates && geminiData.candidates.length > 0) {
            const generatedText = geminiData.candidates[0].content.parts[0].text;
            res.json({ template: generatedText });
        } else {
            console.error('Gemini API Error:', geminiData);
            res.status(500).json({ error: 'Failed to generate template. Please try again.', details: geminiData });
        }

    } catch (error) {
        console.error('Error generating template with AI:', error);
        res.status(500).json({ error: 'Internal server error generating template.', details: error.message });
    }
});

app.get('/smtp-tester-status', async (req, res) => {
    try {
        const liveContent = await fs.readFile(path.join(__dirname, '..', 'live.txt'), 'utf-8').catch(() => '');
        const dieContent = await fs.readFile(path.join(__dirname, '..', 'die.txt'), 'utf-8').catch(() => '');
        const invalidContent = await fs.readFile(path.join(__dirname, '..', 'invalid.txt'), 'utf-8').catch(() => '');
        const summaryContent = await fs.readFile(path.join(__dirname, '..', 'summary.txt'), 'utf-8').catch(() => '');

        const liveCount = liveContent.split('\n').filter(Boolean).length;
        const dieCount = dieContent.split('\n').filter(Boolean).length;
        const invalidCount = invalidContent.split('\n').filter(Boolean).length;

        let totalLoadedCount = 0;
        const totalMatch = summaryContent.match(/Total: (\d+)/);
        if (totalMatch && totalMatch[1]) {
            totalLoadedCount = parseInt(totalMatch[1], 10);
        }

        res.json({
            live: liveContent,
            die: dieContent,
            invalid: invalidContent,
            summary: summaryContent,
            liveCount: liveCount,
            dieCount: dieCount,
            invalidCount: invalidCount,
            totalLoadedCount: totalLoadedCount
        });
    } catch (error) {
        console.error("Error getting SMTP tester status:", error);
        res.status(500).json({ message: 'Error getting SMTP tester status.', error: error.message });
    }
});

app.post('/clear-failed-emails', async (req, res) => {
    try {
        await fs.unlink(path.join(__dirname, '..', 'fail.txt'));
        res.status(200).send('Failed emails cleared successfully!');
    } catch (error) {
        if (error.code === 'ENOENT') {
            res.status(200).send('No failed file to clear.');
        } else {
            console.error("Error clearing failed emails:", error);
            res.status(500).send(`Error clearing failed emails: ${error.message}`);
        }
    }
});

app.post('/clear-sent-emails', async (req, res) => {
    try {
        await fs.unlink(path.join(__dirname, '..', 'success.txt'));
        res.status(200).send('Sent emails cleared successfully!');
    } catch (error) {
        if (error.code === 'ENOENT') {
            res.status(200).send('No sent file to clear.');
        } else {
            console.error("Error clearing sent emails:", error);
            res.status(500).send(`Error clearing sent emails: ${error.message}`);
        }
    }
});

app.post('/pause-sender', (req, res) => {
    if (senderProcess) {
        senderProcess.kill(); // Send a termination signal to the process
        senderProcess = null;
        isSenderRunning = false;
        res.status(200).send('Sender paused successfully.');
    } else {
        res.status(400).send('No sender running to pause.');
    }
});

app.post('/terminate-sender', (req, res) => {
    if (senderProcess) {
        senderProcess.kill(); // Terminate the process
        senderProcess = null;
        isSenderRunning = false;
        res.status(200).send('Sender terminated successfully.');
    } else {
        res.status(400).send('No sender running to terminate.');
    }
});

app.post('/pause-smtp-test', (req, res) => {
    if (smtpCheckerProcess) {
        smtpCheckerProcess.kill(); // Send a termination signal to the process
        smtpCheckerProcess = null;
        res.status(200).send('SMTP test paused successfully.');
    } else {
        res.status(400).send('No SMTP test running to pause.');
    }
});

app.post('/stop-smtp-test', (req, res) => {
    if (smtpCheckerProcess) {
        smtpCheckerProcess.kill(); // Terminate the process
        smtpCheckerProcess = null;
        res.status(200).send('SMTP test stopped successfully.');
    } else {
        res.status(400).send('No SMTP test running to stop.');
    }
});

// ===========================================================
// 🧩 PERIODIC AUTHORIZATION CHECK
// ===========================================================
async function iniciarVerificacaoPeriodica() {
    const { id } = await getMachineId();
    console.log("🔒 Starting periodic authorization check every 5 minutes...");

    setInterval(async () => {
        try {
            const response = await fetch(`http://localhost:3000/check-approval-status?id=${id}`);
            const data = await response.json();

            if (!data.approved) {
                console.error("🚫 Authorization revoked or expired. Shutting down client.");
                process.exit(1); // Exit the process if no longer authorized
            }
        } catch (error) {
            console.error("⚠️ Failed to connect to authorization server for periodic check. Please check your connection and ensure the server is running.");
        }
    }, 300000); // 300000 ms = 5 minutes
}

// ===========================================================
// 🧩 CLIENT STATUS UPDATE (ONLINE/OFFLINE)
// ===========================================================
async function updateClientStatus(status) {
    const { id, hostname } = await getMachineId();
    console.log(`🔄 Updating status to: ${status}`);
    try {
        await fetch('http://localhost:3000/update-client-status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, hostname, status })
        });
        console.log(`✅ Client status (${hostname}) updated to ${status} on server.`);
    } catch (error) {
        // Do not block the client if it fails to notify, just log the error.
        console.error(`⚠️ Failed to update status to ${status}: ${error.message}`);
    }
}


(async () => {
    // Start the server first so the authorization endpoints are available
    server.listen(port, () => {
        console.log(`✅ Monitoring server listening on http://localhost:${port}`);
    });

    // Initial authorization check
    const authorized = await verificarAutorizacao();
    if (!authorized) {
        console.error("🚫 Machine not authorized. Shutting down.");
        process.exit(1);
    }

    // Client is authorized, notify server it's online
    await updateClientStatus('online');

    console.log("🎉 Server fully authorized and ready.");

    // Start periodic verification in the background
    iniciarVerificacaoPeriodica();
})();

// Handle graceful shutdown to notify the server that it's going offline
const cleanupAndExit = async () => {
    await updateClientStatus('offline');
    process.exit(0);
};

process.on('SIGINT', cleanupAndExit); // Catch Ctrl+C
process.on('SIGTERM', cleanupAndExit); // Catch `kill` command
