export type ProviderKind = 'local' | 'external'
export type ProviderRuntime = 'ollama' | 'openai-compatible' | 'managed-api'
export type ModelUseCase = 'social-copy' | 'reasoning' | 'multilingual' | 'vision' | 'speed'

export interface ModelRecommendation {
  id: string
  name: string
  family: string
  useCases: ModelUseCase[]
  idealFor: string
  requirements: string
  notes: string
}

export interface ProviderProfile {
  id: string
  name: string
  kind: ProviderKind
  runtime: ProviderRuntime
  description: string
  privacy: string
  tradeOff: string
  onboarding: string[]
  models: ModelRecommendation[]
}

export const providerProfiles: ProviderProfile[] = [
  {
    id: 'ollama-local',
    name: 'Ollama Local',
    kind: 'local',
    runtime: 'ollama',
    description:
      'Execução local para texto e agentes, ideal para privacidade, custo zero por token e experimentação em ambiente próprio.',
    privacy: 'Os prompts e resultados permanecem na sua infraestrutura.',
    tradeOff: 'Exige GPU/RAM local e tuning de modelo conforme o hardware.',
    onboarding: [
      'Instale o Ollama na máquina host ou em uma VM local.',
      'Baixe um modelo com `ollama pull <modelo>`.',
      'Mantenha a API local acessível em `http://127.0.0.1:11434`.',
      'Selecione o modelo ideal para escrita, revisão ou automação.',
    ],
    models: [
      {
        id: 'qwen3-7b',
        name: 'Qwen 3 7B',
        family: 'Qwen',
        useCases: ['social-copy', 'multilingual', 'speed'],
        idealFor: 'Copy para redes sociais, PT-BR, instruções estruturadas e respostas rápidas.',
        requirements: 'Funciona bem em setups intermediários com quantização.',
        notes: 'Excelente custo-benefício para quem quer qualidade sem hardware extremo.',
      },
      {
        id: 'llama3-3-8b',
        name: 'Llama 3.3 8B',
        family: 'Llama',
        useCases: ['social-copy', 'reasoning'],
        idealFor: 'Texto geral, brainstorming, assistente all-rounder e ecossistema amplo.',
        requirements: 'Boa opção de entrada para uso diário local.',
        notes: 'Família com mais material de apoio e compatibilidade de ferramentas.',
      },
      {
        id: 'mistral-small-3',
        name: 'Mistral Small 3',
        family: 'Mistral',
        useCases: ['speed', 'social-copy'],
        idealFor: 'Fluxos rápidos, múltiplas gerações e iteração curta.',
        requirements: 'Leve para ambientes com menos folga de GPU.',
        notes: 'Boa escolha para filas de geração e testes frequentes.',
      },
    ],
  },
  {
    id: 'lmstudio-openai',
    name: 'LM Studio / Gateway Compatível',
    kind: 'local',
    runtime: 'openai-compatible',
    description:
      'Camada local para expor modelos por API compatível com OpenAI, útil para trocar motores sem reescrever o app.',
    privacy: 'Permite centralizar modelos locais e regras de acesso dentro da rede.',
    tradeOff: 'Precisa configuração extra do servidor compatível.',
    onboarding: [
      'Suba o LM Studio ou outro gateway compatível com OpenAI.',
      'Aponte a base URL da API no painel de configurações.',
      'Selecione um modelo publicado no gateway.',
      'Use para unificar modelos locais ou um proxy híbrido.',
    ],
    models: [
      {
        id: 'qwen3-14b',
        name: 'Qwen 3 14B',
        family: 'Qwen',
        useCases: ['multilingual', 'reasoning', 'social-copy'],
        idealFor: 'Times que querem mais qualidade mantendo controle local.',
        requirements: 'Demanda hardware mais robusto que a faixa 7B/8B.',
        notes: 'Boa camada intermediária antes de partir para modelos muito pesados.',
      },
      {
        id: 'qwen2-5-coder',
        name: 'Qwen 2.5 Coder',
        family: 'Qwen',
        useCases: ['reasoning', 'speed'],
        idealFor: 'Automação técnica, prompts estruturados e pipelines internos.',
        requirements: 'Melhor aproveitado em gateway com presets por tarefa.',
        notes: 'Útil quando o produto evoluir para automações e conectores.',
      },
    ],
  },
  {
    id: 'external-managed',
    name: 'APIs Externas',
    kind: 'external',
    runtime: 'managed-api',
    description:
      'Modelos gerenciados para máxima qualidade, contexto longo, multimodalidade e menor fricção operacional.',
    privacy: 'Os dados trafegam para provedores terceiros; use com política clara.',
    tradeOff: 'Tem custo variável, dependência externa e exige gestão de chaves.',
    onboarding: [
      'Cadastre a chave do provedor desejado.',
      'Defina limites de uso, orçamento e política de retenção.',
      'Use preferencialmente por proxy seguro no backend.',
      'Ative como fallback para cenários que o modelo local não cobre.',
    ],
    models: [
      {
        id: 'gpt-class',
        name: 'OpenAI / compatíveis',
        family: 'GPT',
        useCases: ['reasoning', 'vision', 'social-copy'],
        idealFor: 'Qualidade alta, multimodalidade e fluxos onde tempo de setup é prioridade.',
        requirements: 'Depende de API key e orçamento por uso.',
        notes: 'Indicado como fallback premium ou operação híbrida.',
      },
      {
        id: 'claude-class',
        name: 'Claude',
        family: 'Anthropic',
        useCases: ['reasoning', 'social-copy'],
        idealFor: 'Escrita refinada, planejamento e análise longa.',
        requirements: 'Precisa proxy seguro para não expor credenciais no cliente.',
        notes: 'Ótimo para revisão final e conteúdo mais editorial.',
      },
      {
        id: 'gemini-class',
        name: 'Gemini',
        family: 'Google',
        useCases: ['vision', 'reasoning', 'speed'],
        idealFor: 'Fluxos multimodais, análise de imagem e contextos extensos.',
        requirements: 'Melhor via backend seguro e controle de orçamento.',
        notes: 'Boa opção para enriquecer analytics com interpretação multimodal.',
      },
    ],
  },
]

export const findProviderProfile = (providerId: string) =>
  providerProfiles.find((provider) => provider.id === providerId)
