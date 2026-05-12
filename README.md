# AutoCreate AI

Studio local-first para criacao, agendamento, operacao e analise de conteudo social, com foco em privacidade, stack propria, conectores backend-first e experimentacao com LLMs locais.

## Estado atual

Hoje a aplicacao ja entrega:

- frontend React + TypeScript + Vite com auth, dashboard, calendario, analytics, studio de criacao, contas, settings e admin
- Supabase local em Docker como base de dados, auth e storage
- scheduler operacional local via `ops-server`
- fluxo backend-first para `Publicar agora` e agendamento
- selecao de conta e asset de destino no estúdio
- painel admin com observabilidade, diagnostico de contas, retry individual e retry em lote da fila
- conectores com readiness, OAuth backend-first, sync de conta e persistencia de assets
- analytics persistido e classificado por origem operacional
- landing page orientada a valor real, destacando publicacao backend-first, recuperacao guiada e arquitetura local-first
- pricing page alinhada ao valor operacional dos planos, com posicionamento por maturidade de uso
- fluxo comercial `Landing -> Pricing -> Register` mais consistente, com cadastro recebendo contexto do plano selecionado

O produto ainda mistura operacao real com partes simuladas nas integracoes externas. O caminho atual e local-first, com APIs externas como fallback controlado.

## Como rodar

### Pre-requisitos

- Node.js 18+
- npm
- Docker Desktop ou engine compativel
- Supabase CLI

### Stack local

Copie `.env.example` para `.env.local` ou ajuste o `.env` atual.

```bash
# 1. Suba o Supabase local
npx supabase start

# 2. Instale dependencias
npm install

# 3. Rode o frontend
npm run dev

# 4. Rode o backend operacional
npm run ops:server

# Opcional: autorun do scheduler
npm run ops:server:auto
```

Frontend: `http://localhost:5175` ou a porta exibida pelo Vite.

Backend operacional: `http://127.0.0.1:8787`.

### Compose local

Com o Supabase local ativo na maquina host:

```bash
docker compose -f docker-compose.local.yml up --build
```

## Fluxos principais

### Publicar agora

1. o studio cria o post
2. salva `scheduled_posts` com `schedule_time` imediato
3. persiste `targetAsset*` em `platform_specific_data`
4. aciona o `ops-server`
5. o scheduler processa somente aquele item

Se nao houver conta conectada, o post cai para rascunho com aviso operacional.

### Agendamento

1. o studio cria o post
2. associa conta e asset de destino
3. persiste o schedule
4. o `ops-server` processa pelo scheduler manual ou autorun

### Operacao de contas

O sistema ja permite:

- iniciar OAuth backend-first
- receber callback no backend
- persistir token e metadados da conta
- renovar token pelo backend quando o provedor suportar refresh
- sincronizar perfil e assets
- tentar auto-refresh antes de falhar `sync` e `publish`
- identificar expiracao e erro operacional
- conduzir reconexao pela UI

## Camada operacional

O `ops-server` atualmente oferece:

- `GET /health`
- `GET /api/ops/summary`
- `GET /api/connectors`
- `POST /api/connectors/test`
- `POST /api/connectors/start`
- `POST /api/connectors/refresh-token`
- `GET /api/connectors/callback/:platform`
- `POST /api/connectors/sync`
- `POST /api/scheduler/run`
- `POST /api/scheduler/requeue`
- `POST /api/scheduler/quarantine`

O admin consome essa camada para:

- processar fila manualmente
- reprocessar falhas individuais
- reprocessar falhas em lote sob filtros
- processar pendentes visiveis
- renovar token de contas expiradas ou com erro diretamente pela UI
- observar refresh manual e auto-refresh no painel admin
- classificar falhas por categoria para acelerar recuperação operacional
- aplicar retry inteligente só para categorias recuperáveis
- mostrar cooldown e ETA da próxima tentativa automática no admin e no calendário
- destacar uma prioridade operacional global no topo do admin, escolhendo automaticamente o gargalo dominante entre DLQ, OAuth, contas e cooldown
- espelhar essa mesma prioridade do momento em `Settings` e `Accounts`, com CTA contextual para OAuth, conectores, sync e revisão operacional
- estender a prioridade do momento também para `Dashboard` e `Calendar`, para transformar visão geral e agenda em pontos de entrada operacionais
- trocar atalhos genéricos por playbooks contextuais em `Dashboard` e `Calendar`, orientando a próxima ação com base na situação real da fila e das contas
- tornar métricas, resumos e leituras visuais do `Dashboard` e do `Calendar` clicáveis, abrindo diretamente o recorte operacional relacionado
- tornar o `Analytics` navegável e operacional, com cards, origens, insights e plataformas abrindo `Admin`, `Accounts` e `Settings` conforme o contexto dos snapshots
- centralizar builders de deep link e regras comuns de encaminhamento operacional em `src/lib/ops-navigation.ts`, reduzindo duplicação entre `Admin`, `Accounts`, `Settings`, `Dashboard`, `Calendar` e `Analytics`
- reutilizar em `src/lib/ops-navigation.ts` a avaliação operacional de plataforma, incluindo expiração de token, sync pendente, recomendação de seção em `Settings` e próxima ação sugerida
- construir no mesmo módulo a `prioridade do momento` global do `Admin`, mantendo alinhado o critério entre DLQ, OAuth, conectores, sync e cooldown
- construir no mesmo módulo os `playbooks` ricos do `Admin`, preservando helper, métricas e CTAs enquanto centraliza a decisão operacional
- centralizar no mesmo módulo a severidade e a prescrição operacional da `DLQ`, mantendo consistente a leitura entre casos críticos, altos, moderados e quarentenados
- reaproveitar no mesmo módulo o estado prescritivo de contas críticas do `Admin`, incluindo expiração, erro, sync pendente, CTA principal e badge de ação
- centralizar no mesmo módulo os builders de `prioridade do momento` de `Settings` e `Accounts`, mantendo o critério prescritivo alinhado entre superfícies de correção operacional
- concentrar no mesmo módulo as heurísticas compartilhadas de `prioridade do momento` e `playbooks` do `Dashboard` e do `Calendar`, mantendo a decisão operacional consistente entre superfícies
- reaproveitar no mesmo helper compartilhado a classificação de falhas, a leitura de cooldown e o formatter de ETA usados por `Admin`, `Dashboard`, `Calendar` e feedbacks operacionais do workspace
- acompanhar saude de contas, eventos e breakdown operacional

Documentacao detalhada: `docs/ops-backend.md`

## IA local e hibrida

Estrategia atual:

- Ollama para texto local
- gateways compativeis com OpenAI para stacks proprias
- modelos externos apenas como fallback premium

### Exemplo com Ollama

```bash
ollama pull qwen3:7b
ollama run qwen3:7b
```

### Imagens

Para stacks locais de imagem, o projeto considera ferramentas compativeis com Stable Diffusion WebUI ou equivalentes.

## Conectores sociais

Readiness atual:

- LinkedIn: `LINKEDIN_CLIENT_ID` e `LINKEDIN_CLIENT_SECRET`
- Facebook e Instagram: `META_APP_ID` e `META_APP_SECRET`
- OAuth backend-first com callback no `ops-server`

Sem essas variáveis, a operacao segue funcional em modo simulado para desenvolvimento e validacao da camada operacional.

## O que ainda falta

Os gaps principais agora sao:

- ampliar a cobertura de refresh e publicacao real por provedor, reduzindo trechos ainda simulados
- coleta real de metricas por plataforma
- retry em lote mais inteligente por filtros de conta e plataforma
- onboarding guiado para exploradores de IA local

## Experiencia comercial atual

Hoje a camada publica do produto ja comunica melhor o estado real da plataforma:

- a `LandingPage` vende o produto como plataforma de criacao + publicacao + monitoramento + recuperacao, em vez de apenas "IA para posts"
- a `PricingPage` diferencia `Starter`, `Professional` e `Private Studio` pelo nivel de operacao, previsibilidade e controle desejado
- a `RegisterPage` recebe contexto do plano escolhido por query string e reforca no cadastro o tipo de jornada que o usuario esta iniciando
- o `AuthLayout` tambem passou a sustentar a proposta de valor do produto, evitando uma quebra brusca entre descoberta, avaliacao e entrada

## Documentacao relacionada

- `docs/project-audit.md`
- `docs/local-first-architecture.md`
- `docs/ops-backend.md`

## Licenca

Uso interno / Proprietario.
