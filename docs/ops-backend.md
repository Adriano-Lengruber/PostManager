# Backend Operacional Local

## Objetivo

Adicionar uma camada local leve para:

- expor saúde operacional do workspace
- resumir posts, analytics, contas e fila
- processar agendamentos pendentes
- desacoplar a execução do scheduler do frontend

## Endpoints

### `GET /health`

Retorna estado geral do serviço e resumo operacional.

### `GET /api/ops/summary`

Retorna:

- uptime do serviço
- saúde do banco
- catálogo de conectores por plataforma
- totais do workspace
- fila do scheduler
- breakdown por plataforma

### `GET /api/connectors`

Retorna o estado dos conectores:

- modo `simulated` ou `env-ready`
- variáveis faltantes
- capacidades por plataforma

### `POST /api/connectors/test`

Executa teste simples de readiness do conector informado.

### `POST /api/connectors/start`

Inicia o fluxo OAuth backend-first para uma plataforma e um `userId`.

### `GET /api/connectors/callback/:platform`

Recebe o callback do provedor, troca o `code` por token e persiste a conta em `social_accounts`.

### `POST /api/connectors/sync`

Sincroniza uma conta social persistida:

- revalida perfil remoto
- atualiza `last_sync_at`
- registra `connector_status`
- propaga erro operacional quando token expira ou a conta falha
- persiste assets remotos em `social_account_assets`

### `POST /api/scheduler/run`

Processa `scheduled_posts` vencidos:

1. marca o item como `posted`
2. marca o post como `published`
3. cria snapshot em `post_analytics`
4. registra eventos em `publication_events`
5. controla retries e falhas terminais

Tambem aceita execucao direcionada com `scheduledPostId`, usada pelo fluxo de `Publicar Agora`:

- o frontend salva o post e enfileira um item imediato em `scheduled_posts`
- o backend processa apenas aquele item quando o studio aciona `publish-now`
- o alvo selecionado permanece em `platform_specific_data` com `targetAsset*`
- o admin e o calendario conseguem refletir destino, tentativas e ultimo erro

## Como rodar

### Via Node local

```bash
npm run ops:server
```

### Via Node local com loop automático

```bash
npm run ops:server:auto
```

### Rodar o scheduler manualmente

```bash
npm run ops:scheduler:run
```

## Compose local

O arquivo `docker-compose.local.yml` sobe:

- `web` em `http://localhost:5173`
- `ops` em `http://localhost:8787`
- `ops` com autorun do scheduler habilitado

Prerequisito:

- Supabase local ativo na máquina host via `npx supabase start`

## Próximos ganhos esperados

- conectores reais por plataforma
- DLQ / fila morta para falhas repetidas
- conectores reais de redes sociais
- coleta real de métricas por plataforma

## Variáveis úteis

- `OPS_SCHEDULER_AUTORUN`: ativa loop automático
- `OPS_SCHEDULER_INTERVAL_MS`: intervalo entre ciclos
- `OPS_WORKER_ID`: identificador do worker
- `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET`: readiness do LinkedIn
- `META_APP_ID` / `META_APP_SECRET`: readiness de Facebook e Instagram
- `LINKEDIN_REDIRECT_URI`: callback do LinkedIn no backend
- `META_REDIRECT_URI`: callback da Meta no backend

## Estado operacional de contas

O `ops-server` agora expõe no resumo:

- saúde agregada das contas (`connected`, `pending`, `error`, `expired`)
- lista resumida de contas sociais com `auth_provider`, `connector_status`, `token_expires_at` e `last_sync_at`
- último refresh por conta com `lastRefreshAt`, `lastRefreshMode` e `lastRefreshSource`
- bloco `tokenRefresh` com totais de refresh manual e auto-refresh
- bloco `failureBreakdown` com categorias operacionais de falha
- contagem de assets sincronizados por conta
- `publicationBreakdown` para diferenciar snapshots de seed, snapshots operacionais, entregas simuladas e pipeline `backend-ready`

## Assets de publicação

O banco local mantém `social_account_assets` para:

- registrar páginas, perfis e destinos válidos por conta
- permitir seleção de alvo no estúdio de criação
- propagar `targetAssetId` e metadados de destino para `scheduled_posts.platform_specific_data`

## Publish Now backend-first

O modo `published` no estúdio não grava mais analytics direto no cliente.

Agora o fluxo é:

1. criar o `post`
2. escolher a conta e o asset de destino
3. enfileirar um `scheduled_post` com `schedule_time` imediato
4. registrar o evento `queued`
5. pedir ao `ops-server` que processe somente esse item

Se não houver conta conectada, o post cai para rascunho com aviso operacional.

Se o disparo imediato falhar:

- o `scheduled_post` continua persistido na fila operacional
- o frontend passa a informar que o item ficou enfileirado para processamento posterior
- quando a falha for retryável com `nextRetryAt`, o studio já comunica o cooldown automático ao usuário

## Recuperação operacional de contas

O produto agora conduz melhor os estados críticos de conector:

1. conta com `token_expires_at` vencido pode tentar renovar o token antes de refazer OAuth
2. conta com `connector_status = error` recomenda revisar credenciais, tentar refresh e depois refazer OAuth se necessario
3. conta OAuth expirada bloqueia `sync` ate renovar o token
4. conta sem assets sincronizados recomenda nova `sync` para popular destinos

Esses sinais aparecem em:

- `Contas`, com ações guiadas e botões de reconexão
- `Admin`, com fila de recuperação e atalhos para corrigir estados críticos

## Renovacao de token

Endpoint novo:

- `POST /api/connectors/refresh-token`

Payload:

```json
{
  "accountId": "uuid-da-conta"
}
```

Comportamento atual:

- `linkedin`: tenta `grant_type=refresh_token` quando a conta possui `refresh_token`
- `facebook` e `instagram`: tenta troca para token longo via `fb_exchange_token`
- contas manuais nao suportam refresh automatico
- `sync` e `publish` tentam auto-refresh antes de falhar quando o token ja expirou

Se o refresh falhar, a conta recebe erro operacional e a UI segue oferecendo reconexao OAuth.

O `Admin` agora também observa:

- quantas contas já passaram por refresh
- quantas renovações aconteceram nas últimas 24h
- quantos casos vieram de `sync-auto` e `publish-auto`
- eventos `token_refreshed` na trilha operacional recente

## Taxonomia de falhas

As falhas operacionais agora são classificadas em categorias para acelerar resposta e retry:

- `token`
- `credentials`
- `rate_limit`
- `configuration`
- `account`
- `simulation`
- `api`
- `unknown`

Essas categorias são aplicadas em:

- erros de `sync`
- falhas de `publish` no scheduler
- erros persistidos em contas
- eventos recentes do backend
- cards e recomendações do `Admin`

## Retry inteligente por categoria

O scheduler agora evita insistir automaticamente em falhas que tipicamente exigem correção humana.

Categorias com retry automático controlado:

- `rate_limit`
- `api`
- `unknown`

Categorias que entram em estado terminal imediatamente:

- `token`
- `credentials`
- `configuration`
- `account`
- `simulation`

Comportamento atual:

- `rate_limit`: volta para `pending` com atraso maior
- `api`: volta para `pending` com atraso curto
- `unknown`: ganha uma nova tentativa curta
- categorias não retryáveis: mudam para `failed` sem consumir novas tentativas automáticas
- o backend registra `retryAt` e `retryPolicyReason` nos eventos de retry
- `schedule_time` passa a refletir a próxima janela automática quando o item entra em cooldown

No `Admin`:

- o lote agora prioriza apenas falhas retryáveis
- cada falha mostra se é `Retry automático` ou `Ação humana`
- a fila mostra cooldown e ETA da próxima tentativa automática
- existe um bloco dedicado de `Fila em cooldown` com contagem por categoria (`rate_limit`, `api`, `unknown`)
- a seção `Próximas retomadas automáticas` ordena os itens por ETA para priorização rápida
- a `DLQ operacional` separa falhas terminais em `Ação manual` e `Tentativas esgotadas`
- os casos mais recentes da `DLQ` destacam modo (`Publish now` ou `Agendado`), tentativas consumidas e ação sugerida
- cada item terminal pode ser movido para `quarentena operacional`, saindo da triagem ativa sem perder rastreabilidade
- o operador ainda pode reprocessar individualmente após ajustar conta, token ou configuração

No `Calendário`:

- itens retryáveis em cooldown continuam visíveis na data/hora da próxima tentativa
- a sidebar de próximos agendamentos mostra `Retry automático` e o ETA restante

## Recuperação de falhas da fila

O `Admin` agora permite agir sobre itens da fila operacional:

1. `Processar agora` para um item `pending`
2. `Reprocessar falha` para um item `failed`
3. `Reprocessar falhas visiveis` em lote dentro do filtro atual
4. `Processar pendentes visiveis` em lote dentro do filtro atual
5. o backend recoloca o item em `pending`, limpa lock/erro e pode disparar processamento imediato

Endpoint novo:

- `POST /api/scheduler/requeue`

Payload:

```json
{
  "scheduledPostId": "uuid-do-item",
  "processNow": true
}
```

Lote:

```json
{
  "scheduledPostIds": ["uuid-1", "uuid-2"],
  "processNow": true
}
```

O backend também registra um evento `requeued` em `publication_events` para manter a trilha operacional.

## DLQ operacional

A aplicação agora trata a `DLQ` como uma leitura semântica sobre itens `failed` da fila:

- `manual_action`: falhas não retryáveis que já exigem correção humana
- `retry_exhausted`: falhas originalmente retryáveis que bateram o limite de tentativas

O `ops-summary` expõe:

- total terminal
- quantos casos são `manual_action`
- quantos caíram em `retry_exhausted`
- quantos já foram `quarantined`
- recorte de `Publish now` versus `Agendado`
- lista dos casos terminais mais recentes com conta, alvo, categoria e sugestão operacional
- lista separada de `quarantinedItems` recentes para auditoria rápida no `Admin`
- filtros rápidos no `Admin` para alternar `Triagem ativa`, `Publish now` e `Quarentenados`
- a fila backend-first também oferece presets rápidos para `Todos`, `Fluxo ativo`, `Cooldown`, `Falhas / DLQ` e `Publish now`
- os filtros/presets principais do `Admin` agora persistem em query string para refresh e deep link operacional
- blocos como `DLQ`, `cooldown` e leituras acionáveis já oferecem atalhos para abrir a fila backend-first no recorte correto
- os cards-resumo da fila (`Publish now`, `Em processamento`, `Com falha`) também funcionam como atalhos clicáveis para a fila filtrada
- a taxonomia de falhas também gera deep links por categoria, sincronizando `DLQ` e fila com o filtro semântico ativo
- o bloco `Leituras acionáveis` também oferece chips rápidos por categoria e links contextuais para abrir a fila no mesmo recorte
- o bloco de `cooldown` agora também oferece chips por categoria (`rate_limit`, `api`, `indefinidas`) e links contextuais por item
- `Eventos recentes do scheduler` agora encaminha diretamente para a visão operacional mais relevante: cooldown, falhas, processamento, postados ou contas
- a página `Accounts` agora aceita filtros persistidos em query string (`platform`, `status`) para refresh, deep link e navegação vinda do `Admin`
- `Saúde das contas`, `Diagnóstico das contas`, `DLQ`, `Fila de recuperação` e `Últimos refreshes` já conseguem abrir `Accounts` no recorte correto
- `Accounts` também passou a destacar a próxima ação operacional por conta, oferecendo CTAs contextuais como iniciar OAuth, renovar token, rodar sync, testar conector e abrir `Settings` ou `Admin` no recorte mais útil
- a página `Settings` agora aceita foco por `section` e `platform`, permitindo deep links operacionais para `OAuth`, `Conectores`, `Infra local` e `IA`
- `Accounts` e `Admin` já conseguem abrir `Settings` diretamente no conector/plataforma relevante para revisão de OAuth, credenciais e pendências de ambiente
- no `Admin`, os atalhos de `Settings` agora escolhem automaticamente a seção mais útil por contexto: `OAuth` para token/credenciais e `Conectores` para configuração, sync, ambiente e demais falhas operacionais
- o topo do `Admin` tambem passou a expor playbooks operacionais acionaveis, com contagem em foco e atalhos diretos para recuperacao OAuth, revisao de conectores/env e fila critica
- o topo do `Admin` agora tambem destaca a `prioridade do momento`, escolhendo automaticamente o gargalo principal entre `DLQ`, `OAuth`, `Contas/Conectores` e `Cooldown`, com um CTA global unico para a proxima acao
- os `playbooks` do topo do `Admin` continuam exibindo helper, contagem em foco e CTAs duplos, mas agora também são construídos por builders compartilhados no módulo operacional
- a severidade e a prescrição operacional de cada item da `DLQ` também passaram a sair do mesmo módulo compartilhado, padronizando a leitura entre `Arquivado`, `Crítica`, `Alta` e `Moderada`
- a leitura prescritiva de `contas críticas` do `Admin` também passou a reutilizar um helper compartilhado, centralizando expiração de token, erro operacional, sync pendente, CTA principal e badge de ação
- `Diagnóstico das contas` e `Leituras acionáveis` no `Admin` agora também prescrevem o próximo passo por cenário, destacando o que fazer agora e promovendo um CTA principal para correção, reprocessamento ou revisão contextual
- a `DLQ operacional` no `Admin` agora também destaca severidade por item (`Crítica`, `Alta`, `Moderada`, `Arquivado`) e promove uma ação principal única por caso, como resolver em `Contas`, corrigir em `Settings` ou reprocessar manualmente
- a navegação agora é bidirecional: `Settings` também oferece retorno contextual para `Accounts` e `Admin` usando o mesmo recorte operacional
- `Settings` também passou a exibir um resumo operacional contextual por plataforma, combinando estado da conta, readiness do conector, pendências de env, sync e próxima ação recomendada
- `Settings` agora também destaca a `prioridade do momento`, escolhendo automaticamente entre `OAuth`, `Conectores` e `Sync` com CTA principal e CTA secundário por plataforma ou recorte ativo
- quando uma plataforma está em foco, `Settings` agora recomenda automaticamente a seção mais útil para correção (`OAuth` ou `Conectores`) e oferece um atalho interno para revisar esse mesmo recorte
- o painel contextual em foco também mostra mini-métricas operacionais da plataforma (`conta`, `auth`, `sync`, `env pendente`) para reduzir a ida e volta entre `Settings`, `Accounts` e `Admin`
- o painel focado de `Settings` agora também permite agir sem sair da página: testar conector, iniciar OAuth, renovar token, rodar sync e abrir diretamente falhas ou cooldown no `Admin`
- na visão geral, cada plataforma também expõe estado resumido, contagem de destinos, sync pendente e atalhos para focar a própria plataforma ou abrir `Accounts` já filtrado
- essa visão geral também passou a oferecer ação rápida por estado da plataforma, como iniciar OAuth, renovar token, rodar sync, testar conector ou abrir o `Admin` já no recorte de falha correspondente
- `Accounts` também passou a destacar a `prioridade do momento`, escolhendo automaticamente entre `token expirado`, `conta desconectada`, `erro operacional` e `sync pendente`, sempre com CTA principal contextual e um atalho complementar de triagem
- `Dashboard` agora também destaca a `prioridade do momento`, escolhendo automaticamente entre `falhas da fila`, `contas críticas`, `cooldown`, `plataformas desconectadas` e `workspace estável`, com links diretos para `Admin`, `Accounts`, `Settings`, `Calendar` ou criação
- o bloco secundário do `Dashboard` deixou de ser um conjunto de atalhos genéricos e passou a expor `playbooks do momento`, priorizando triagem de falhas, recuperação de contas, expansão de cobertura e análise conforme o estado real do workspace
- os cards-resumo e blocos visuais do `Dashboard` também passaram a ser navegáveis: métricas abrem conteúdo, agenda ou analytics, enquanto os gráficos direcionam para `analytics` ou para contas filtradas por plataforma
- `Calendar` agora segue a mesma linguagem operacional, promovendo como prioridade principal `falhas`, `cooldown`, `OAuth` ou `próxima janela saudável`, para que a agenda também sirva como superfície de triagem e não apenas de visualização
- o `Calendar` também passou a exibir uma leitura operacional resumida da agenda e `playbooks da agenda`, com ações específicas para bloqueios terminais, cooldown, OAuth crítico e proteção da próxima janela
- os resumos do `Calendar` agora também são clicáveis: cards do mês e por plataforma abrem os recortes certos, mini-métricas levam para falhas/cooldown/contas e os próximos agendamentos já abrem o item correspondente na fila operacional
- `Analytics` também deixou de ser apenas leitura passiva: os cards principais agora abrem dashboard, criação, contas ou fila operacional conforme o indicador, o breakdown de origem leva para `Admin` ou `Settings`, e os insights viram atalhos para recuperação de contas, revisão de conectores ou acompanhamento da operação
- a leitura por plataforma no `Analytics` agora permite abrir diretamente `Accounts` ou `Settings` por rede social, e os blocos de posts com performance passaram a apontar para a superfície mais coerente com a origem do snapshot (`Accounts`, `Settings` ou `Admin`)
- os builders de deep link e regras reutilizadas para encaminhar o operador entre `Admin`, `Accounts` e `Settings` foram centralizados em `src/lib/ops-navigation.ts`, reduzindo duplicação e deixando os CTAs operacionais consistentes em todas as superfícies
- esse mesmo módulo agora também concentra a avaliação operacional básica de plataforma, reaproveitando em `Settings` e `Accounts` sinais como `token expirado`, `sync pendente`, `missing env`, `seção recomendada` e `próxima ação`
- a `prioridade do momento` global do `Admin` também passou a ser construída no mesmo módulo compartilhado, mantendo consistente o critério de escalonamento entre `DLQ`, `OAuth`, `conectores/sync`, `cooldown` e operação estável
- os `playbooks` ricos do `Admin` também passaram a ser montados no mesmo módulo, centralizando helper textual, contadores em foco, severidade visual e CTAs de recuperação
- a severidade/prescrição da `DLQ` também passou a ser calculada no mesmo módulo, reaproveitando a mesma convenção textual e visual para itens quarentenados, falhas críticas e casos de revisão manual
- o mesmo módulo também passou a concentrar o estado prescritivo das contas críticas exibidas no `Admin`, reduzindo duplicação entre o diagnóstico completo e a fila de recuperação
- os cards de `prioridade do momento` de `Settings` e `Accounts` também passaram a ser construídos no mesmo módulo, alinhando o critério prescritivo para `OAuth`, `conector`, `sync` e `conta desconectada`
- `src/lib/ops-navigation.ts` também passou a concentrar heurísticas compartilhadas de `prioridade do momento` e `playbooks` para `Dashboard` e `Calendar`, preservando a UI atual enquanto centraliza a decisão operacional reutilizável
- com isso, `Dashboard` e `Calendar` agora partem do mesmo núcleo para decidir se o gargalo principal está em `falhas`, `cooldown`, `OAuth`, `contas críticas`, `plataformas desconectadas` ou `agenda saudável`
- o mesmo módulo também centraliza a classificação textual de falhas, a detecção de itens em `cooldown`, o critério de retry automático e o formatter de ETA reaproveitado por `Admin`, `Dashboard`, `Calendar` e feedbacks operacionais do workspace

Endpoint novo:

- `POST /api/scheduler/quarantine`

Payload:

```json
{
  "scheduledPostId": "uuid-do-item",
  "reason": "Arquivado manualmente no Admin após triagem de DLQ."
}
```

Comportamento:

- só aceita itens `failed`
- persiste a marca semântica em `scheduled_posts.platform_specific_data.dlq`
- remove o item da triagem ativa da `DLQ`
- registra o evento `quarantined` em `publication_events`
- itens quarentenados continuam disponíveis para reprocessamento manual posterior
