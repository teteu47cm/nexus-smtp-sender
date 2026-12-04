# Nexus SMTP Sender

Painel web em **Node.js** para operação, monitoramento e teste de envio por SMTP — com dashboard em tempo real, relatórios e controle de campanhas.

![Node.js](https://img.shields.io/badge/Node.js-ESM-339933?style=flat-square&logo=node.js)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

## Visão geral

O **Nexus SMTP** centraliza a gestão de contas SMTP, templates de mensagem e filas de envio em uma interface única (Nexus v4). O backend expõe API REST + **WebSocket** para atualizar o dashboard sem refresh.

## Principais recursos

- **Dashboard** — status de envios, falhas categorizadas (spam, caixa cheia, inválido, etc.) e paginação de logs
- **Controle de envio** — iniciar, pausar e encerrar o worker; carregar listas por arquivo
- **Testador SMTP** — validação de credenciais com classificação live / die / inválido
- **Filtro de qualidade** — modo que testa SMTPs da lista antes da campanha
- **Relatórios** — histórico de campanhas com métricas e exportação
- **Rastreamento** — pixel de abertura com geolocalização e user-agent (quando HTTPS está configurado)
- **Configuração** — assunto, remetente, Reply-To e integração opcional com API Gemini para templates
- **HTTPS opcional** — suporte a `key.pem` / `cert.pem` locais

## Stack

| Camada | Tecnologia |
|--------|------------|
| Servidor | Express 5, `server.mjs` (ESM) |
| E-mail | Nodemailer |
| Tempo real | `ws` |
| Worker | `src/work.js`, `src/app.js` |
| UI | HTML estático (`monitoring.html`) |

## Início rápido

```bash
git clone https://github.com/teteu47cm/nexus-smtp-sender.git
cd nexus-smtp-sender
npm install
cp config.example.json config.json   # edite com suas chaves locais
```

Crie o arquivo de contas (não versionado):

```text
bin/contas
```

Formato: `host;porta;usuario;senha` (uma conta por linha).

Suba o painel:

```bash
node src/server.mjs
```

Abra **http://localhost:3000** (ou **https** se os certificados existirem).

Scripts auxiliares: `go.bat`, `smtp-checker.js`, `organize_list.py`.

## Variáveis / scripts opcionais

Scrapers Discord (`discord_cloud_scraper.py`, `scraper_last.py`) usam:

- `DISCORD_CHANNEL_ID`
- `DISCORD_USER_TOKEN`

Não commite tokens; configure apenas no ambiente local.

## Estrutura

```text
src/
  server.mjs      # API + WebSocket + painel
  work.js         # lógica de envio
  core/           # mailer, workers
  util/           # templates e formatação
public/           # assets do painel (servidos na raiz)
bin/contas        # SMTPs (local, gitignored)
```

## Segurança

- `config.json`, listas, logs e credenciais SMTP estão no `.gitignore`.
- Use repositório e VPS com acesso restrito; rotacione chaves se expostas acidentalmente.

## Autor

**[@teteu47cm](https://github.com/teteu47cm)** — portfolio de automação e backends Node.js.

## Licença

MIT — use por sua conta e risco, respeitando leis de spam e provedores de e-mail.