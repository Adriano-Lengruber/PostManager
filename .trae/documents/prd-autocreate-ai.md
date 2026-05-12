## 1. Product Overview

O AutoCreate AI é uma plataforma SaaS que automatiza a criação de conteúdo para redes sociais. O usuário fornece uma ideia básica e o sistema gera automaticamente arte visual, texto otimizado, hashtags relevantes e agenda as publicações.

* Resolve o problema da criação manual e demorada de conteúdo para redes sociais

* Público-alvo: criadores de conteúdo, pequenas empresas, profissionais de marketing digital

* Ajuda a economizar tempo e manter consistência na presença online

* Valor de mercado: ferramenta acessível para automatização de marketing digital

## 2. Core Features

### 2.1 User Roles

| Role         | Registration Method | Core Permissions                                                                 |
| ------------ | ------------------- | -------------------------------------------------------------------------------- |
| Usuário Free | Cadastro com email  | 10 posts/mês, marca d'água, redes básicas                                        |
| Usuário Pro  | Assinatura mensal   | Posts ilimitados, todas as redes, analytics, agendamento avançado, Trend Catcher |
| Admin        | Convite interno     | Gestão de usuários, configurações do sistema                                     |

### 2.2 Feature Module

Nossa plataforma consiste nos seguintes principais componentes:

1. **Dashboard principal**: visão geral de posts, estatísticas, criação rápida
2. **Criador de conteúdo (Local AI)**: interface para inserir ideia, gerar arte/texto/hashtags usando modelos locais (Ollama / Stable Diffusion) rodando no hardware do servidor para zerar custos de API.
3. **Capturador de Tendências (Trend Catcher)**: Automação para capturar posts virais e em alta no nicho do usuário em tempo real para servir de referência e insight.
4. **Calendário de posts**: agendamento, visualização de posts programados
5. **Gestão de contas**: integração com redes sociais (LinkedIn, Instagram e Facebook), configurações de postagem
6. **Analytics**: desempenho dos posts, engajamento, métricas por rede

### 2.3 Page Details

| Page Name           | Module Name          | Feature description                                                                                             |
| ------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------- |
| Dashboard           | Visão geral          | Exibir total de posts criados, posts agendados, performance recente. Mostrar cards de ações rápidas             |
| Dashboard           | Estatísticas         | Gráficos de engajamento, crescimento de seguidores, posts mais bem sucedidos                                    |
| Criador de Conteúdo | Input de ideia       | Campo de texto para usuário descrever sua ideia de post com sugestões de prompts                                |
| Criador de Conteúdo | Gerador de arte      | Gerar imagens via IA Local (Stable Diffusion), opções de estilo, tamanhos para diferentes redes                 |
| Criador de Conteúdo | Gerador de texto     | Criar texto otimizado via IA Local (Ollama - ex: Llama 3 / Mistral) para cada rede social, tom de voz ajustável |
| Criador de Conteúdo | Gerador de hashtags  | Sugerir hashtags relevantes e populares por rede social                                                         |
| Trend Catcher       | Descoberta           | Feed de posts em alta no setor do usuário, filtros por engajamento/rede, botão "Usar como Referência"           |
| Calendário de Posts | Visualização mensal  | Calendário interativo mostrando posts agendados, cores por rede social                                          |
| Calendário de Posts | Agendamento          | Selecionar data/hora, timezone, repetição de posts, filas de postagem                                           |
| Gestão de Contas    | Integrações          | Conectar contas do LinkedIn, Instagram e Facebook (Graph API), autorização OAuth                                |
| Gestão de Contas    | Configurações padrão | Definir horários ideais, configurações de privacidade, templates de postagem                                    |
| Analytics           | Performance geral    | Métricas de engajamento, alcance, cliques, evolução temporal                                                    |
| Analytics           | Análise por rede     | Comparar performance entre LinkedIn e Instagram, identificar melhores horários                                  |
| Login/Registro      | Autenticação         | Cadastro com email/senha, login social, recuperação de senha                                                    |
| Perfil do Usuário   | Informações pessoais | Editar nome, foto, bio, preferências de notificação                                                             |
| Perfil do Usuário   | Plano e uso          | Visualizar limite de posts usados, upgrade de plano, histórico de pagamento                                     |

## 3. Core Process

### Fluxo do Usuário Regular:

1. Usuário faz login na plataforma
2. Acessa o Criador de Conteúdo
3. Digita sua ideia de post no campo de texto
4. Sistema gera automaticamente: arte visual, texto otimizado e hashtags
5. Usuário revisa e edita se necessário
6. Seleciona as redes sociais de destino
7. Agenda o post ou publica imediatamente
8. Acompanha performance no Analytics

### Fluxo de Agendamento:

1. Após criar conteúdo, usuário escolhe "Agendar para depois"
2. Seleciona data e horário no calendário
3. Sistema valida conflitos e melhores horários
4. Confirma agendamento
5. Sistema publica automaticamente na hora marcada

```mermaid
graph TD
    A[Login] --> B[Dashboard]
    B --> C[Criador de Conteúdo]
    C --> D[Gerar Arte]
    C --> E[Gerar Texto]
    C --> F[Gerar Hashtags]
    D --> G[Pré-visualização]
    E --> G
    F --> G
    G --> H{Escolher Ação}
    H --> I[Publicar Agora]
    H --> J[Agendar Post]
    J --> K[Calendário]
    I --> L[Redes Sociais]
    K --> L
    L --> M[Analytics]
    B --> N[Gestão de Contas]
    B --> O[Analytics]
```

## 4. User Interface Design

### 4.1 Design Style

* **Cores primárias**: Roxo (#6B46C1) e azul (#3B82F6) - transmitem inovação e confiança

* **Cores secundárias**: Branco (#FFFFFF) e cinza claro (#F3F4F6) - limpeza e modernidade

* **Botões**: Estilo arredondado com sombras suaves, hover effects em gradiente

* **Fontes**: Inter para textos, Poppins para títulos - modernas e legíveis

* **Layout**: Card-based com navegação lateral, design limpo e espaçoso

* **Ícones**: Estilo outline minimalista, animações sutis em interações

### 4.2 Page Design Overview

| Page Name           | Module Name         | UI Elements                                                                                 |
| ------------------- | ------------------- | ------------------------------------------------------------------------------------------- |
| Dashboard           | Visão geral         | Cards com estatísticas em gradiente, gráficos com Chart.js, botões de ação com ícones       |
| Criador de Conteúdo | Input de ideia      | Textarea grande com placeholder inspirador, contador de caracteres, botão gerar em destaque |
| Criador de Conteúdo | Gerador de arte     | Grid de imagens geradas (3x3), botão de regenerar, seletor de estilo com cards visuais      |
| Criador de Conteúdo | Pré-visualização    | Mockups reais do LinkedIn e Instagram, toggle entre redes, botões de editar/publicar        |
| Calendário de Posts | Visualização mensal | Calendário colorido com eventos, drag-and-drop para reagendar, filtros por rede social      |
| Analytics           | Performance geral   | Gráficos de linha e barras interativos, cards de métricas com ícones, filtros de período    |

### 4.3 Responsiveness

* **Desktop-first**: Otimizado para telas grandes (1440px), experiência completa

* **Mobile-adaptive**: Layout responsivo para tablets (768px) e smartphones (375px)

* **Touch optimization**: Botões maiores em mobile, gestos de swipe nos calendários

* **Progressive Web App**: Funciona offline, instalação como app nativo

