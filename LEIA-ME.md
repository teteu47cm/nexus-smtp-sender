# GUIA DE OPERAÇÃO - PROJETO SMTP SENDER (sem extrator bancário)

Repositório: https://github.com/teteu47cm/nexus-smtp-sender
## teteu47cm

Este projeto possui duas formas de operação: **Terminal (CLI)** para envios rápidos e **Painel Web** para gestão completa, extração e rastreamento.

---

### 1. COMO INICIAR O PAINEL WEB (RECOMENDADO)
O painel web centraliza a extração da cloud e o envio.
1.  Abra o terminal na pasta `root/smtp1`.
2.  Execute o comando: `node src/server.mjs`.
3.  Abra o seu navegador e acesse: `http://localhost:3000`.
4.  No painel, você encontrará as abas:
    *   **Dashboard:** Status em tempo real dos envios.
    *   **Cloud Search:** Onde você digita as palavras-chave para puxar e-mails da nuvem.
    *   **Configurações:** Para ajustar assuntos, nomes e APIs.

---

### 2. ETAPA 1: EXTRAÇÃO (CLOUD SEARCH)
Para buscar novos e-mails na nuvem:
1.  No **Painel Web**, vá na seção **Cloud Search**.
2.  Digite o termo de busca (ex: "vendas", "contato").
3.  Clique em **"Buscar na Cloud"**. O sistema irá extrair os logins e salvar no histórico.
4.  Os resultados aparecem na tela e são salvos automaticamente para o próximo passo.

---

### 3. ETAPA 2: ORGANIZAÇÃO E FILTRO
Antes de enviar, você deve limpar a lista:
*   **Via Web:** O painel possui botões para atualizar e filtrar a lista de SMTPs.
*   **Via Terminal:** Execute `python organize_list.py` para remover duplicatas da sua base.

---

### 4. ETAPA 3: CONFIGURAÇÃO DE SMTPS
Adicione suas contas de envio:
*   **Arquivo:** `bin/contas` (não versionado — crie localmente).
*   **Formato:** `host;port;user;pass`.
*   **Dica:** Você pode testar se os SMTPs estão "vivos" usando o botão **"Check SMTP"** no painel web.

---

### 5. ETAPA 4: EXECUÇÃO DO ENVIADOR (SENDER)
Você pode iniciar o envio de duas formas:
*   **Pelo Painel Web:** Cole o conteúdo do e-mail, selecione a lista e clique em **"Start Sender"**.
*   **Pelo Terminal:** Execute o `go.bat` ou `node src/app.js` e informe o nome do arquivo (ex: `lista.txt`).

---

### 6. RASTREAMENTO (PIXEL TRACKING)
O projeto conta com um sistema de rastreamento de visualização:
*   Quando o cliente abre o e-mail, o IP, Localização e Dispositivo dele aparecem no **Dashboard** em tempo real.
*   Os logs de sucesso ficam em `live.txt` e os erros na pasta `erros smtp/`.

---
**NOTA:** O servidor web (`server.mjs`) deve estar rodando para que o rastreamento (pixel) e o dashboard funcionem corretamente.
