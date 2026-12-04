<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Nexus Dashboard | Rick Cooder</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.6.0/jquery.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/all.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&family=Roboto:wght@300;400;700&display=swap" rel="stylesheet">
    <style>
        body { background-color: #0a0a0a; color: #e0e0e0; font-family: 'Roboto', sans-serif; }
        .nexus-card { background: rgba(20, 20, 20, 0.8); border: 1px solid #333; border-radius: 8px; padding: 20px; }
        .status-sent { color: #10b981; font-weight: bold; } /* Green for Lives */
        .status-opened { color: #06b6d4; font-weight: bold; } /* Cyan for Opened */
        .status-failed { color: #f43f5e; }
        .status-clicked { color: #8b5cf6; font-weight: bold; }
        .scrollable-list { height: 400px; overflow-y: auto; font-family: monospace; font-size: 12px; }
    </style>
</head>
<body class="p-8">
    <div class="max-w-7xl mx-auto">
        <header class="flex justify-between items-center mb-8 border-b border-zinc-800 pb-4">
            <h1 class="text-3xl font-orbitron text-emerald-500 tracking-widest">NEXUS SENDER</h1>
            <div class="flex gap-4">
                <button onclick="clearSentEmails()" class="bg-zinc-800 px-4 py-2 rounded text-sm hover:bg-zinc-700">Limpar Enviados</button>
                <button onclick="terminateSender()" class="bg-rose-900 px-4 py-2 rounded text-sm hover:bg-rose-800">Encerrar Envio</button>
            </div>
        </header>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="nexus-card text-center">
                <div class="text-4xl font-orbitron text-emerald-400" id="stat-sent">0</div>
                <div class="text-zinc-500 text-xs uppercase mt-2">Enviados (Lives)</div>
            </div>
            <div class="nexus-card text-center">
                <div class="text-4xl font-orbitron text-cyan-400" id="stat-opened">0</div>
                <div class="text-zinc-500 text-xs uppercase mt-2">Abertos</div>
            </div>
            <div class="nexus-card text-center">
                <div class="text-4xl font-orbitron text-purple-400" id="stat-clicks">0</div>
                <div class="text-zinc-500 text-xs uppercase mt-2">Cliques</div>
            </div>
        </div>

        <div class="nexus-card">
            <h2 class="font-orbitron text-zinc-400 mb-4 flex items-center gap-2">
                <i class="fas fa-list"></i> LOGS DE ENVIO EM TEMPO REAL
            </h2>
            <div id="log-list" class="scrollable-list space-y-1">
                <!-- Logs injected here -->
            </div>
        </div>
    </div>

    <script>
        function fetchDashboardData() {
            fetch('/status')
                .then(r => r.json())
                .then(data => {
                    $('#stat-sent').text(data.total_sent);
                    $('#stat-opened').text(data.total_opened);
                    $('#stat-clicks').text(data.total_clicks);
                    
                    const list = $('#log-list');
                    list.empty();
                    data.emails.forEach(e => {
                        let statusClass = 'status-' + e.type;
                        list.append(`<div class="border-b border-zinc-900 py-1">
                            <span class="text-zinc-600">[${new Date(e.timestamp).toLocaleTimeString()}]</span>
                            <span class="${statusClass}">${e.status}</span>
                            <span class="text-zinc-300 ml-2">${e.recipient}</span>
                            <span class="text-zinc-600 text-[10px] italic"> via ${e.smtpUser}</span>
                        </div>`);
                    });
                });
        }

        const ws = new WebSocket(`ws://${window.location.host}`);
        ws.onmessage = (event) => {
            const msg = JSON.parse(event.data);
            if (msg.type === 'email_opened' || msg.type === 'email_clicked') {
                fetchDashboardData();
            }
        };

        window.clearSentEmails = () => fetch('/clear-sent-emails', {method: 'POST'}).then(() => fetchDashboardData());
        window.terminateSender = () => fetch('/terminate-sender', {method: 'POST'}).then(() => fetchDashboardData());

        setInterval(fetchDashboardData, 5000);
        fetchDashboardData();
    </script>
</body>
</html>
