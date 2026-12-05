# Nexus SMTP Sender

Painel web em **Node.js** para operação, monitoramento e teste de envio por SMTP — com dashboard em tempo real, relatórios e controle de campanhas.

![Node.js](https://img.shields.io/badge/Node.js-ESM-339933?style=flat-square&logo=node.js)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express)
![Licença](https://img.shields.io/badge/licença-MIT-blue?style=flat-square)

## Pré-visualização

<p align="center">
  <img src="docs/images/painel.png" alt="Painel Nexus SMTP v4.0 — dashboard de monitoramento" width="900"/>
</p>

## Visão geral

O **Nexus SMTP** centraliza a gestão de contas SMTP, modelos de mensagem e filas de envio em uma interface única (Nexus v4). O backend expõe API REST e **WebSocket** para atualizar o painel sem recarregar a página.

## Principais recursos

- **Dashboard** — status de envios, falhas categorizadas (spam, caixa cheia, e-mail inválido, etc.) e paginação de logs
- **Controle de envio** — iniciar, pausar e encerrar o worker; carregar listas por arquivo
- **Testador SMTP** — validação de credenciais com classificação (ativo, inválido, morto)
- **Filtro de qualidade** — testa cada SMTP da lista antes da campanha
- **Relatórios** — histórico de campanhas com métricas e exportação
- **Rastreamento** — pixel de abertura com geolocalização e navegador (com HTTPS configurado)
- **Configuração** — assunto, nome do remetente, e-mail de resposta e integração opcional com API Gemini
- **HTTPS opcional** — suporte a certificados locais `key.pem` e `cert.pem`

## Tecnologias

| Camada | Tecnologia |
|--------|------------|
| Servidor | Express 5, `server.mjs` (ESM) |
| E-mail | Nodemailer |
| Tempo real | WebSocket (`ws`) |
| Envio | `src/work.js`, `src/app.js` |
| Interface | HTML estático (`monitoring.html`) |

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

Inicie o painel:

```bash
node src/server.mjs
```

Acesse **http://localhost:3000** (ou **https** se os certificados existirem).

Scripts auxiliares: `go.bat`, `smtp-checker.js`, `organize_list.py`.

## Scripts opcionais (Discord)

Os scrapers `discord_cloud_scraper.py` e `scraper_last.py` usam as variáveis de ambiente:

- `DISCORD_CHANNEL_ID`
- `DISCORD_USER_TOKEN`

Não envie tokens para o Git; configure só na sua máquina.

## Variáveis de ambiente

| Variável | Uso |
|----------|-----|
| `TRACKING_BASE_URL` | URL pública do painel para pixel/cliques (padrão `http://127.0.0.1:3000`) |
| `TRACKING_CLICK_REDIRECT_URL` | Destino após clique rastreado no módulo `ENVIADOR_SMTPS` |
| `AUTH_SERVER_URL` | Servidor opcional de aprovação/status de cliente (deixe vazio para desativar) |
| `DEPLOY_ROOT` | Raiz da instalação em scripts `vps_work*` (padrão: diretório atual) |

## Estrutura

```text
src/
  server.mjs      # API + WebSocket + painel
  work.js         # lógica de envio
  core/           # mailer e workers
  util/           # templates e formatação
bin/contas        # SMTPs (local, ignorado pelo Git)
```

## Segurança

- `config.json`, listas, logs e credenciais SMTP estão no `.gitignore`.
- Mantenha o repositório e o servidor com acesso restrito; troque as chaves se houver vazamento.

## Autor

**[Matheus Alencar de Araújo](https://github.com/teteu47cm)** (`teteu47cm`) — automação e backends em Node.js.

## Licença

MIT — utilize por sua conta e responsabilidade, respeitando legislação de comunicação e políticas dos provedores de e-mail.