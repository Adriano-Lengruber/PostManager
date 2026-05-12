# Arquitetura Local-First

## Objetivo

Consolidar a plataforma como um studio de automacao, observabilidade e operacao de conteudo, priorizando:

- privacidade dos dados
- controle sobre banco e autenticacao
- execucao local de modelos
- opcao de fallback para APIs externas
- facilidade para usuarios aventureiros experimentarem stacks proprias

## Stack Recomendada

### Camada de dados

- Supabase local com Docker
- Postgres local
- Auth local
- Storage local
- Studio local para administracao

### Camada de IA

- Ollama para modelos locais de texto
- LM Studio ou gateway compativel com OpenAI para trocar modelos sem reescrever a aplicacao
- APIs externas apenas como fallback premium

### Camada de aplicacao

- Frontend React atual
- `ops-server` como camada operacional local
- Servicos de dados desacoplados por dominio
- Workers locais para agendamento, publicacao e coleta de metricas

## Direcionamento por modulo

### Criacao de Conteudo

- Provider selecionavel por workspace/usuario
- Perfil de modelo por tarefa: copy, revisao, brainstorm, insights
- Presets de prompt por rede social

### Agendamento

- Persistir posts e schedules no banco local
- Processar fila em worker separado
- Auditar tentativas, retries, tempo de fila e erros por conector
- Permitir retry individual e em lote no painel admin

### Integracoes Sociais

- Tokens protegidos via backend local
- Estado de conexao, expiracao e escopos no admin
- Historico por conta conectada
- Assets sincronizados por conta para selecao de destino

### Analytics

- Tabela de snapshots por post
- Tabela de agregados por rede, horario e campanha
- Insights gerados por modelo local sobre desempenho
- Classificacao da origem dos snapshots entre seed, operacao e simulacao

### Admin

- Saude do banco, auth, storage e workers
- Mix de providers e custo evitado por uso local
- Estado de filas e retries
- Taxa de sucesso por rede social
- Fila backend-first com filtros e acoes operacionais
- Recuperacao guiada de contas expiradas ou com erro

## Estado implementado

Ja esta implementado hoje:

1. Supabase local como base principal.
2. Workspace persistido para dashboard, calendario, analytics e contas.
3. `ops-server` para resumo operacional e scheduler.
4. `Publicar agora` backend-first via `scheduled_posts`.
5. OAuth backend-first e sync de assets de conta.
6. Admin com observabilidade, retry, refresh de token e recuperacao operacional.

## Fluxo arquitetural atual

1. o frontend cria ou agenda o post
2. o banco persiste `posts`, `scheduled_posts` e dados de destino
3. o `ops-server` processa a fila
4. eventos sao gravados em `publication_events`
5. snapshots sao gravados em `post_analytics`
6. o admin e o analytics leem a maturidade operacional desse fluxo

## Fluxo de migracao

1. Subir Supabase local com Docker.
2. Versionar e validar migrations/seed.
3. Criar `.env.local` apontando para as portas locais.
4. Evoluir conectores simulados para conectores reais.
5. Implementar refresh de token por provedor.
6. Liberar fallback externo com proxy seguro.

## Operacao para usuarios aventureiros

- Instalar Docker Desktop
- Rodar `npx supabase start`
- Instalar Ollama
- Baixar pelo menos um modelo 7B/8B e um modelo mais forte para revisao
- Configurar o app para local-first
- Testar criacao, salvamento, agendamento e leitura de metricas

## Modelos sugeridos

### Entrada

- Qwen 3 7B
- Llama 3.3 8B
- Mistral Small 3

### Intermediario

- Qwen 3 14B
- modelos especializados em coding/reasoning para automacao futura

### Premium/Fallback

- provedores externos apenas quando for necessario visao, contexto longo ou revisao premium

## O que falta na proxima fase

- publicar de fato nas APIs das redes
- coletar metricas reais por plataforma
- amadurecer refresh de token por provedor e acoplar ao publish real
- enriquecer filtros e operacoes em lote do admin
- ligar a criacao de conteudo ao provider ativo
- adicionar trilha guiada no produto para setup local
