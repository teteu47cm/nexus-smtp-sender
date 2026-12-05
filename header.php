<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Nexus - Módulos</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&family=Inter:wght@300;400;600&display=swap" rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <style>
        :root { --accent-cyan: #00e5ff; --accent-blue: #007bff; --bg-dark: #05070a; --card-bg: #0a101a; --border-color: rgba(0, 229, 255, 0.2); }
        body { background-color: var(--bg-dark); color: #ffffff; font-family: "Inter", sans-serif; margin: 0; min-height: 100vh; overflow-x: hidden; }
        .font-orbitron { font-family: "Orbitron", sans-serif; }
        
        .sidebar { width: 260px; background: rgba(10, 16, 26, 0.95); backdrop-filter: blur(10px); border-right: 1px solid var(--border-color); position: fixed; height: 100%; z-index: 1000; overflow-y: auto; transition: 0.3s; }
        .sidebar-header { padding: 25px; border-bottom: 1px solid var(--border-color); text-align: center; }
        .sidebar-header img { height: 40px; filter: drop-shadow(0 0 8px var(--accent-cyan)); }
        
        .menu-link { display: flex; align-items: center; gap: 12px; padding: 10px 20px; color: #94a3b8; border-radius: 12px; margin: 2px 15px; font-size: 0.8rem; font-weight: 500; transition: all 0.3s; text-decoration: none; cursor: pointer; }
        .menu-link:hover, .menu-link.active { background: rgba(0, 229, 255, 0.1); color: var(--accent-cyan); box-shadow: inset 0 0 10px rgba(0, 229, 255, 0.05); }
        
        .cascade-container { display: none; padding-left: 10px; margin-bottom: 10px; }
        .cascade-container.active { display: block; }
        .menu-link i.fa-chevron-down { font-size: 10px; margin-left: auto; transition: 0.3s; }
        .menu-link.open i.fa-chevron-down { transform: rotate(180deg); }
        
        .sub-item { padding: 8px 15px; margin: 2px 10px; display: flex; flex-direction: column; gap: 2px; }
        .sub-item .title { font-size: 11px; font-weight: 600; display: flex; align-items: center; gap: 8px; color: #cbd5e1; }
        .sub-item .desc { font-size: 9px; color: #64748b; margin-left: 20px; }
        .sub-item:hover .title { color: var(--accent-cyan); }
        
        .online-dot { width: 6px; height: 6px; background: #10b981; border-radius: 50%; box-shadow: 0 0 5px #10b981; }
        .group-sep { font-size: 9px; text-transform: uppercase; color: #475569; letter-spacing: 1px; padding: 15px 25px 5px; font-family: 'Orbitron', sans-serif; }

        .main { margin-left: 260px; transition: 0.3s; width: calc(100% - 260px); min-height: 100vh; display: flex; flex-direction: column; }
        .topbar { height: 80px; margin: 15px 25px; background: rgba(10, 16, 26, 0.8); backdrop-filter: blur(12px); border: 1px solid var(--border-color); border-radius: 20px; display: flex; align-items: center; justify-content: space-between; padding: 0 25px; position: sticky; top: 15px; z-index: 900; }
        .info-pill { background: rgba(0, 229, 255, 0.05); border: 1px solid var(--border-color); padding: 6px 18px; border-radius: 99px; font-size: 0.75rem; color: #94a3b8; font-family: "Orbitron", sans-serif; }
        
        .nexus-card { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: 20px; padding: 25px; transition: 0.3s; height: 100%; }
        .nexus-card:hover { border-color: var(--accent-cyan); transform: translateY(-5px); box-shadow: 0 0 20px rgba(0, 229, 255, 0.1); }
        
        .nexus-input { width: 100%; background: rgba(0,0,0,0.3); border: 1px solid var(--border-color); color: #fff; padding: 12px 20px; border-radius: 12px; font-size: 14px; outline: none; transition: 0.3s; text-align: center; }
        .nexus-input:focus { border-color: var(--accent-cyan); }
        .nexus-btn { background: var(--accent-cyan); color: #000 !important; font-weight: 700; padding: 12px 25px; border-radius: 12px; border: none; cursor: pointer; transition: 0.3s; width: 100%; text-transform: uppercase; letter-spacing: 1px; font-size: 12px; display: flex; align-items: center; justify-content: center; gap: 8px; }
        .nexus-btn:hover { filter: brightness(1.1); transform: translateY(-2px); }
        .nexus-table { width: 100%; border-collapse: separate; border-spacing: 0 8px; }
        .nexus-table th { padding: 12px; text-align: left; color: #555; font-size: 11px; text-transform: uppercase; }
        .nexus-table td { padding: 15px; background: rgba(255,255,255,0.02); border-top: 1px solid rgba(255,255,255,0.05); border-bottom: 1px solid rgba(255,255,255,0.05); }
        .section-title { font-family: 'Orbitron', sans-serif; font-size: 16px; font-weight: 700; color: var(--accent-cyan); margin-bottom: 20px; display: flex; align-items: center; gap: 10px; text-transform: uppercase; }

        #space-bg { position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: -1; background: radial-gradient(circle at 50% 50%, #0a192f 0%, #05070a 100%); }
        .star { position: absolute; background: white; border-radius: 50%; opacity: 0.3; }
        @media (max-width: 900px) { .sidebar { transform: translateX(-100%); } .sidebar.open { transform: translateX(0); } .main { margin-left: 0; width: 100%; } }
    </style>
</head>
<body>
    <div id="space-bg"></div>
    <aside class="sidebar" id="sidebar">
        <div class="sidebar-header"><img src="/logo.png"></div>
        <div class="pb-20 space-y-6">
            <div>
                <div class="text-[10px] font-orbitron text-slate-500 uppercase tracking-widest mb-2 px-4">Principal</div>
                <a href="/painel.php" class="menu-link"><i class="fas fa-home"></i> Início</a>
                <div class="text-[10px] font-orbitron text-slate-500 uppercase tracking-widest mt-4 mb-2 px-4">Financeiro</div>
                <a href="/renovar.php" class="menu-link"><i class="fas fa-wallet"></i> Renovar / Upgrade</a>
                <a href="/extrato.php" class="menu-link"><i class="fas fa-file-invoice-dollar"></i> Extrato</a>
            </div>

            <div>
                <div class="text-[10px] font-orbitron text-slate-500 uppercase tracking-widest mb-2 px-4">Financeiro</div>
                <a href="/renovar.php" class="menu-link"><i class="fas fa-wallet"></i> Renovar / Upgrade</a>
                <a href="/extrato.php" class="menu-link"><i class="fas fa-file-invoice-dollar"></i> Extrato</a>
            </div>

            <?php if($adm_status >= 1): ?>
            <div>
                <div class="text-[10px] font-orbitron text-red-500/50 uppercase tracking-widest mb-2 px-4">Administração</div>
                <a href="#" class="menu-link text-red-400 hover:text-red-300" title="Configure o URL do painel admin no seu deploy"><i class="fas fa-shield-alt"></i> Painel Admin</a>
            </div>
            <?php endif; ?>

            <div>
                <div class="text-[10px] font-orbitron text-cyan-500/50 uppercase tracking-widest mb-2 px-4">Consultas & Acessos</div>
                <a href="/databases.php" class="menu-link"><i class="fas fa-cubes"></i> Módulos de Consulta</a>
                <a href="/checker_logins.php" class="menu-link"><i class="fas fa-key"></i> Checker Logins</a>
                <a href="/databases.php?cat=cloud" class="menu-link"><i class="fas fa-cloud"></i> Cloud Logins</a>
            </div>

            <div>
                <div class="text-[10px] font-orbitron text-slate-500 uppercase tracking-widest mb-2 px-4">Ferramentas</div>
                <a href="/databases.php?cat=disparo" class="menu-link"><i class="fas fa-rocket"></i> Spam / Disparo</a>
                <a href="/databases.php?cat=geradores" class="menu-link"><i class="fas fa-random"></i> Geradores</a>
                <a href="/databases.php?cat=ia" class="menu-link"><i class="fas fa-robot"></i> Inteligência Artificial</a>
                <a href="/databases.php?cat=marketing" class="menu-link"><i class="fab fa-instagram"></i> Rede Social</a>
            </div>

            <div>
                <div class="text-[10px] font-orbitron text-slate-500 uppercase tracking-widest mb-2 px-4">Suporte</div>
                <a href="/forum.php" class="menu-link"><i class="fas fa-comments"></i> Fórum</a>
                <a href="/tickets.php" class="menu-link"><i class="fas fa-life-ring"></i> Registrar Ticket</a>
            </div>

            <div>
                <div class="text-[10px] font-orbitron text-slate-500 uppercase tracking-widest mb-2 px-4">Sessão</div>
                <a href="/logout.php" class="menu-link text-red-400 hover:bg-red-500/10"><i class="fas fa-sign-out-alt"></i> Sair</a>
            </div>
        </div>
    </aside>

    <div class="main">
        <header class="topbar">
            <div class="flex sm:hidden items-center"><img src="/logo.png" class="h-8 cursor-pointer" onclick="toggleSidebar()"></div>
            <div class="hidden sm:flex gap-3"><div class="info-pill">Plano: <b><?= $plano_atual ?></b></div><div class="info-pill">Expira: <b><?= $expira_label ?></b></div></div>
            <div class="flex items-center gap-4">
                <button onclick="openNotifs()" class="relative text-slate-400 hover:text-cyan-400 transition"><i class="fas fa-bell text-lg"></i><span class="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span></button>
                <div class="text-right hidden sm:block"><div class="text-xs text-slate-400 font-orbitron"><?= $usuario_sessao ?></div><div class="text-[10px] text-cyan-400 font-bold uppercase"><?= $cargo_label ?></div></div>
                <img src="https://ui-avatars.com/api/?name=<?= urlencode($usuario_sessao) ?>&background=00e5ff&color=000&bold=true" class="w-10 h-10 rounded-xl border-2 border-nexus-border cursor-pointer" onclick="toggleSidebar()">
            </div>
        </header>

        <div class="content-wrapper p-8">
            <?php
            if (isset($module_file) && file_exists($module_file)) {
                include $module_file;
            } else {
                echo '<div class="text-center py-20"><h2 class="text-2xl font-orbitron text-cyan-400">Selecione um módulo para iniciar</h2></div>';
            }
            ?>
        </div>
    </div>
    
    <script>
        function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }
        function toggleCascade(el) {
            el.classList.toggle('open');
            const next = el.nextElementSibling;
            if (next && next.classList.contains('cascade-container')) {
                next.classList.toggle('active');
            }
        }
        const space = document.getElementById("space-bg");
        for (let i = 0; i < 60; i++) {
            const star = document.createElement("div");
            star.className = "star";
            star.style.left = Math.random() * 100 + "%";
            star.style.top = Math.random() * 100 + "%";
            star.style.width = star.style.height = (Math.random() * 2 + 1) + "px";
            space.appendChild(star);
        }
    </script>


</body>
</html>