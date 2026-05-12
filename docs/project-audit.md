# Auditoria do Projeto

## Resumo Executivo

O projeto deixou de ser apenas um prototipo visual e ja opera como uma base funcional local-first. A autenticacao, persistencia principal, agendamento, parte da observabilidade e o fluxo backend-first de publicacao ja estao implementados. O foco agora nao e mais "tirar do mock" o produto inteiro, e sim evoluir as integracoes reais, reduzir simulacao operacional e fechar os gaps de conectores e metricas externas.

## O que ja existe

- Frontend React + TypeScript + Vite com shell autenticado.
- Supabase local em Docker para banco, auth e storage.
- Dashboard, calendario, analytics, contas e studio conectados ao workspace persistido.
- `ops-server` para resumo operacional, scheduler, retries e eventos.
- `Publicar agora` backend-first com `scheduled_posts` e processamento direcionado.
- Persistencia de `publication_events` para trilha operacional.
- OAuth backend-first para conectores sociais.
- Sync de contas e assets remotos em `social_account_assets`.
- Admin transformado em control tower com:
  - saude de contas
  - breakdown operacional
  - fila backend-first
  - retry individual e em lote
  - processamento manual de itens pendentes
- Settings com explicacao de stack local, conectores e modelos.
- Landing, pricing e cadastro com abordagem mais orientada a conversao e conectada ao valor real do produto.

## Gaps atuais

### Integracoes sociais reais

- A camada de conectores ainda mistura readiness real com entrega simulada.
- Falta publicar de fato nas APIs das plataformas, nao apenas preparar o pipeline.
- O refresh de token ja ganhou base operacional, mas ainda precisa ser amadurecido por provedor e acoplado aos cenarios de publish real.

### Analytics externos

- O produto ja persiste snapshots e classifica origem operacional.
- Ainda falta coletar metricas reais por rede social e substituir snapshots simulados progressivamente.

### Operacao avançada

- Ja existe retry individual e em lote por filtro visivel.
- Ja existe `DLQ` explicita, quarentena e cooldown com leitura operacional no `Admin`.
- Ainda faltam filtros mais ricos por conta/conector e reprocessamento em massa mais inteligente.

### Produto e onboarding

- A base local-first ja esta bem posicionada.
- Landing, pricing e auth ja explicam melhor o valor da plataforma.
- Ainda falta trilha guiada mais forte dentro do produto para usuarios que querem configurar stack propria de IA e conectores.

## Evolucao realizada

### Dados e Backend

- Workspace principal saiu do modelo predominantemente mockado para dados persistidos.
- Agendamento e publicacao agora passam por `scheduled_posts`.
- O scheduler registra tentativas, falhas, processamento e publicacao.
- Eventos ficam auditados em `publication_events`.

### Operacao e Admin

- O admin placeholder foi substituido por painel operacional real.
- O painel agora acompanha:
  - fila
  - due now
  - retries
  - estados de conta
  - assets sincronizados
  - origem dos snapshots
  - maturidade entre fluxo simulado e backend-ready

### IA e Configuracao

- A aplicacao ganhou central de configuracao para providers e modelos.
- O produto foi alinhado a uma estrategia local-first com fallback externo controlado.

### UX e Design

- O shell foi refinado para uma leitura mais premium e operacional.
- Landing, pricing, auth e admin comunicam melhor o posicionamento do produto.

## Prioridades recomendadas agora

1. Implementar publicacao real por conector.
2. Amadurecer refresh real de token por provedor acoplado ao publish real.
3. Coletar metricas reais por plataforma.
4. Evoluir retry em lote com filtros por conta, conector e plataforma.
5. Criar onboarding guiado no produto para stack local e exploracao de LLMs.

## Conclusao

A base ja pode ser tratada como uma aplicacao local-first funcional em evolucao, e nao mais como apenas um prototipo visual. O trabalho daqui em diante se concentra em maturidade operacional e integracoes reais.
