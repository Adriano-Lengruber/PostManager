## 1. Architecture design

```mermaid
graph TD
    A[User Browser] --> B[React Frontend Application]
    B --> C[Supabase SDK]
    C --> D[Supabase Auth]
    C --> E[Supabase Database]
    C --> F[Supabase Storage]
    B --> G[External APIs]
    G --> H[Hugging Face API]
    G --> I[Unsplash API]
    G --> J[LinkedIn API]
    G --> K[Instagram Basic Display API]

    subgraph "Frontend Layer"
        B
    end

    subgraph "Backend Layer (Supabase BaaS)"
        D
        E
        F
    end

    subgraph "External Services"
        H
        I
        J
        K
    end
```

## 2. Technology Description

- **Frontend**: React@18 + tailwindcss@3 + vite + TypeScript
- **Initialization Tool**: vite-init
- **Backend**: Supabase (BaaS - Backend as a Service)
- **Database**: PostgreSQL (via Supabase)
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage (para imagens geradas)
- **APIs Gratuitas**: 
  - Hugging Face API (geração de texto via modelos open-source)
  - Unsplash API (imagens gratuitas quando IA não for suficiente)
  - LinkedIn API (postagem automatizada)
  - Instagram Basic Display API (postagem básica)

## 3. Route definitions

| Route | Purpose |
|-------|---------|
| / | Landing page com informações do produto e call-to-action |
| /login | Página de login com email/senha e opções sociais |
| /register | Cadastro de novos usuários com plano gratuito |
| /dashboard | Dashboard principal com visão geral e estatísticas |
| /create | Interface de criação de conteúdo com geradores |
| /calendar | Calendário de posts agendados e histórico |
| /accounts | Gestão de contas conectadas de redes sociais |
| /analytics | Dashboard de analytics com métricas e gráficos |
| /profile | Perfil do usuário e configurações de conta |
| /pricing | Página de planos e upgrade para Pro |

## 4. API definitions

### 4.1 Core API Endpoints

**Autenticação via Supabase**
```
POST /auth/v1/token
GET /auth/v1/user
POST /auth/v1/logout
```

**Geração de Conteúdo**
```
POST /api/generate-text
POST /api/generate-image
POST /api/generate-hashtags
```

Request para geração de texto:
```json
{
  "prompt": "Dicas de produtividade para desenvolvedores",
  "tone": "professional",
  "platform": "linkedin",
  "max_length": 300
}
```

Response:
```json
{
  "content": "🚀 Dica de produtividade: Use a técnica Pomodoro!...",
  "hashtags": ["#produtividade", "#desenvolvimento", "#dica"],
  "suggested_image_prompt": "developer working focused in modern office"
}
```

**Agendamento de Posts**
```
POST /api/schedule-post
GET /api/scheduled-posts
DELETE /api/scheduled-posts/:id
```

Request para agendamento:
```json
{
  "content": "Texto do post...",
  "image_url": "https://storage.supabase.co/image.jpg",
  "platforms": ["linkedin", "instagram"],
  "schedule_time": "2024-01-15T14:00:00Z",
  "timezone": "America/Sao_Paulo"
}
```

## 5. Server architecture diagram

```mermaid
graph TD
    A[Client / Frontend] --> B[Supabase Client SDK]
    B --> C[Supabase Auth Service]
    B --> D[Supabase Database]
    B --> E[Supabase Storage]
    B --> F[Edge Functions]
    F --> G[Hugging Face API]
    F --> H[Social Media APIs]

    subgraph "Client Side"
        A
    end

    subgraph "Supabase Infrastructure"
        B
        C
        D
        E
        F
    end

    subgraph "External APIs"
        G
        H
    end
```

## 6. Data model

### 6.1 Data model definition

```mermaid
erDiagram
    USERS ||--o{ POSTS : creates
    USERS ||--o{ SOCIAL_ACCOUNTS : owns
    USERS ||--o{ SUBSCRIPTIONS : has
    POSTS ||--o{ SCHEDULED_POSTS : contains
    POSTS ||--o{ POST_ANALYTICS : has
    SOCIAL_ACCOUNTS ||--o{ SCHEDULED_POSTS : posts_to

    USERS {
        uuid id PK
        string email
        string name
        string plan
        timestamp created_at
        timestamp updated_at
    }

    POSTS {
        uuid id PK
        uuid user_id FK
        string content
        string image_url
        json hashtags
        string status
        timestamp created_at
    }

    SOCIAL_ACCOUNTS {
        uuid id PK
        uuid user_id FK
        string platform
        string username
        string access_token
        json metadata
        timestamp connected_at
    }

    SCHEDULED_POSTS {
        uuid id PK
        uuid post_id FK
        uuid account_id FK
        timestamp schedule_time
        string status
        json platform_specific_data
        timestamp posted_at
    }

    POST_ANALYTICS {
        uuid id PK
        uuid post_id FK
        integer likes
        integer shares
        integer comments
        integer reach
        json raw_data
        timestamp collected_at
    }

    SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        string plan_type
        timestamp start_date
        timestamp end_date
        string status
        json payment_info
    }
```

### 6.2 Data Definition Language

**Tabela de Usuários (users)**
```sql
-- create table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    plan VARCHAR(20) DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
    posts_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- criar índices
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_plan ON users(plan);

-- permissões Supabase
GRANT SELECT ON users TO anon;
GRANT ALL PRIVILEGES ON users TO authenticated;
```

**Tabela de Posts (posts)**
```sql
-- create table
CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    image_url TEXT,
    hashtags JSONB,
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'published', 'failed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- criar índices
CREATE INDEX idx_posts_user_id ON posts(user_id);
CREATE INDEX idx_posts_status ON posts(status);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);

-- permissões Supabase
GRANT SELECT ON posts TO anon;
GRANT ALL PRIVILEGES ON posts TO authenticated;
```

**Tabela de Contas Sociais (social_accounts)**
```sql
-- create table
CREATE TABLE social_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    platform VARCHAR(20) NOT NULL CHECK (platform IN ('linkedin', 'instagram')),
    username VARCHAR(100) NOT NULL,
    access_token TEXT NOT NULL,
    metadata JSONB,
    connected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- criar índices
CREATE INDEX idx_social_accounts_user_id ON social_accounts(user_id);
CREATE INDEX idx_social_accounts_platform ON social_accounts(platform);

-- permissões Supabase
GRANT SELECT ON social_accounts TO anon;
GRANT ALL PRIVILEGES ON social_accounts TO authenticated;
```

**Tabela de Posts Agendados (scheduled_posts)**
```sql
-- create table
CREATE TABLE scheduled_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    account_id UUID REFERENCES social_accounts(id) ON DELETE CASCADE,
    schedule_time TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'posted', 'failed')),
    platform_specific_data JSONB,
    posted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- criar índices
CREATE INDEX idx_scheduled_posts_post_id ON scheduled_posts(post_id);
CREATE INDEX idx_scheduled_posts_account_id ON scheduled_posts(account_id);
CREATE INDEX idx_scheduled_posts_schedule_time ON scheduled_posts(schedule_time);

-- permissões Supabase
GRANT SELECT ON scheduled_posts TO anon;
GRANT ALL PRIVILEGES ON scheduled_posts TO authenticated;
```

## 7. Considerações de Segurança e Performance

### 7.1 Segurança
- **Rate Limiting**: Limitar requisições por usuário (100/h para free, 500/h para pro)
- **Validação de Inputs**: Sanitização de todos os inputs no frontend e backend
- **CORS**: Configurar apenas domínios autorizados no Supabase
- **Tokens de API**: Armazenar access tokens de redes sociais de forma segura
- **HTTPS**: Todo tráfego deve ser criptografado

### 7.2 Performance
- **Caching**: Usar React Query para cache de dados no frontend
- **Lazy Loading**: Carregar componentes sob demanda
- **Image Optimization**: Comprimir imagens antes de upload para Supabase Storage
- **Pagination**: Implementar paginação em listas de posts e analytics
- **Background Jobs**: Usar Supabase Edge Functions para processamento assíncrono

### 7.3 Escalabilidade
- **Database Indexing**: Índices em campos frequentemente consultados
- **Connection Pooling**: Supabase gerencia automaticamente
- **CDN**: Usar Supabase CDN para imagens
- **Monitoring**: Implementar logging com Sentry (plano gratuito)

## 8. Roadmap de Implementação

### Fase 1 (MVP - 2 semanas)
- Setup do projeto com React + Supabase
- Autenticação básica
- Criação manual de posts
- Integração com LinkedIn

### Fase 2 (Core Features - 3 semanas)
- Gerador de texto com Hugging Face
- Gerador de imagens com APIs gratuitas
- Calendário de agendamento
- Integração com Instagram

### Fase 3 (Enhancements - 2 semanas)
- Analytics básico
- Sistema de planos free/pro
- Templates de posts
- Otimizações de performance

### Fase 4 (Polish - 1 semana)
- Testes e correções de bugs
- Documentação
- Landing page de vendas
-