import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { User } from '@/types'
import { providerProfiles } from '@/lib/ai/catalog'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  setUser: (user: User | null) => void
  setLoading: (loading: boolean) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setLoading: (loading) => set({ isLoading: loading }),
  logout: () => set({ user: null, isAuthenticated: false }),
}))

interface SettingsState {
  brandVoice: string
  aiMode: 'local-first' | 'hybrid' | 'external-first'
  activeProviderId: string
  activeModelId: string
  localSupabaseUrl: string
  localSupabaseStudioUrl: string
  localSupabaseDbUrl: string
  openAiCompatibleUrl: string
  externalApiKeyName: string
  setBrandVoice: (voice: string) => void
  setAiMode: (mode: SettingsState['aiMode']) => void
  setActiveProviderId: (providerId: string) => void
  setActiveModelId: (modelId: string) => void
  updateConnectionField: (
    field: 'localSupabaseUrl' | 'localSupabaseStudioUrl' | 'localSupabaseDbUrl' | 'openAiCompatibleUrl' | 'externalApiKeyName',
    value: string
  ) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      brandVoice: 'Profissional, direto ao ponto e inovador. Uso de emojis com moderação.',
      aiMode: 'local-first',
      activeProviderId: providerProfiles[0]?.id || 'ollama-local',
      activeModelId: providerProfiles[0]?.models[0]?.id || 'qwen3-7b',
      localSupabaseUrl: 'http://127.0.0.1:54321',
      localSupabaseStudioUrl: 'http://127.0.0.1:54323',
      localSupabaseDbUrl: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
      openAiCompatibleUrl: 'http://127.0.0.1:1234/v1',
      externalApiKeyName: '',
      setBrandVoice: (voice) => set({ brandVoice: voice }),
      setAiMode: (mode) => set({ aiMode: mode }),
      setActiveProviderId: (providerId) => set((state) => {
        const provider = providerProfiles.find((item) => item.id === providerId)
        return {
          activeProviderId: providerId,
          activeModelId: provider?.models[0]?.id || state.activeModelId,
        }
      }),
      setActiveModelId: (modelId) => set({ activeModelId: modelId }),
      updateConnectionField: (field, value) => set({ [field]: value } as Pick<SettingsState, typeof field>),
    }),
    {
      name: 'autocreate-settings',
    }
  )
)

interface ContentGenerationState {
  prompt: string
  generatedContent: string
  generatedHashtags: string[]
  generatedImageUrl: string | null
  isGenerating: boolean
  setPrompt: (prompt: string) => void
  setGeneratedContent: (content: string) => void
  setGeneratedHashtags: (hashtags: string[]) => void
  setGeneratedImageUrl: (url: string | null) => void
  setIsGenerating: (generating: boolean) => void
  reset: () => void
}

export const useContentGenerationStore = create<ContentGenerationState>((set) => ({
  prompt: '',
  generatedContent: '',
  generatedHashtags: [],
  generatedImageUrl: null,
  isGenerating: false,
  setPrompt: (prompt) => set({ prompt }),
  setGeneratedContent: (content) => set({ generatedContent: content }),
  setGeneratedHashtags: (hashtags) => set({ generatedHashtags: hashtags }),
  setGeneratedImageUrl: (url) => set({ generatedImageUrl: url }),
  setIsGenerating: (generating) => set({ isGenerating: generating }),
  reset: () => set({
    prompt: '',
    generatedContent: '',
    generatedHashtags: [],
    generatedImageUrl: null,
    isGenerating: false,
  }),
}))
