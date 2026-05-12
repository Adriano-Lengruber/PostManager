import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useContentGenerationStore, useSettingsStore } from '@/stores'
import { Sparkles, Calendar, Send, RefreshCw, ThumbsUp, MessageCircle, Share2, MoreHorizontal, Bookmark } from 'lucide-react'
import { format } from 'date-fns'
import { generateTextWithOllama } from '@/lib/ai/ollama'
import { generateImageWithSD } from '@/lib/ai/stablediffusion'
import { toast } from 'sonner'
import { useCreatePostWorkflow, useWorkspaceSnapshot } from '@/hooks/useWorkspace'

export default function CreateContentPage() {
  const [prompt, setPrompt] = useState('')
  const [tone, setTone] = useState('professional')
  const [platform, setPlatform] = useState('linkedin')
  const [isGenerating, setIsGenerating] = useState(false)
  const [scheduleDate, setScheduleDate] = useState('')
  const [scheduleTime, setScheduleTime] = useState('')
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [selectedAssetId, setSelectedAssetId] = useState('')

  const {
    generatedContent,
    generatedHashtags,
    generatedImageUrl,
    setGeneratedContent,
    setGeneratedHashtags,
    setGeneratedImageUrl,
  } = useContentGenerationStore()
  const { brandVoice } = useSettingsStore()
  const { data } = useWorkspaceSnapshot()
  const createPost = useCreatePostWorkflow()

  useEffect(() => {
    const reference = sessionStorage.getItem('trend_reference')
    if (reference) {
      setPrompt(`Reescreva este post com as minhas palavras:\n\n${reference}`)
      sessionStorage.removeItem('trend_reference')
    }
  }, [])

  const normalizedPlatform = (platform === 'twitter' ? 'linkedin' : platform) as 'linkedin' | 'instagram' | 'facebook'
  const availableAccounts = (data?.socialAccounts || []).filter((account) => account.platform === normalizedPlatform)
  const availableAssets = (data?.socialAccountAssets || []).filter((asset) =>
    selectedAccountId ? asset.account_id === selectedAccountId : availableAccounts.some((account) => account.id === asset.account_id)
  )

  useEffect(() => {
    const nextAccountId = availableAccounts[0]?.id || ''
    setSelectedAccountId((current) => (current && availableAccounts.some((account) => account.id === current) ? current : nextAccountId))
  }, [normalizedPlatform, data?.socialAccounts])

  useEffect(() => {
    const nextAssetId = availableAssets[0]?.id || ''
    setSelectedAssetId((current) => (current && availableAssets.some((asset) => asset.id === current) ? current : nextAssetId))
  }, [selectedAccountId, data?.socialAccountAssets, normalizedPlatform])

  const generateContent = async () => {
    if (!prompt.trim()) return
    
    setIsGenerating(true)
    
    try {
      const systemPrompt = `Você é um especialista em marketing digital e copywriting. 
Crie um post altamente engajador para ${platform} com o tom ${tone}. 
DIRETRIZES DE MARCA (BRAND VOICE): ${brandVoice}
Responda APENAS com o conteúdo final do post, sem explicações adicionais, notas ou aspas de introdução. 
No final, adicione de 3 a 5 hashtags relevantes separadas por espaço na última linha.`
      
      const imagePrompt = `professional high quality image, ${prompt}, digital art, highly detailed, trending on artstation`

      const [textResult, imageResult] = await Promise.allSettled([
        generateTextWithOllama(prompt, systemPrompt),
        generateImageWithSD(imagePrompt)
      ])

      if (textResult.status === 'fulfilled') {
        const fullText = textResult.value
        const lines = fullText.split('\n')
        
        // Extract hashtags from the last line if it contains '#'
        let contentText = fullText
        let extractedHashtags: string[] = []
        
        const lastLine = lines[lines.length - 1]
        if (lastLine && lastLine.includes('#')) {
          extractedHashtags = lastLine.match(/#[^\s#]+/g) || []
          contentText = lines.slice(0, -1).join('\n').trim()
        }
        
        setGeneratedContent(contentText)
        setGeneratedHashtags(extractedHashtags)
      } else {
        console.error('Error generating text:', textResult.reason)
        setGeneratedContent('Erro ao gerar o texto. Verifique se o Ollama está rodando localmente na porta 11434.')
      }

      if (imageResult.status === 'fulfilled') {
        setGeneratedImageUrl(imageResult.value)
      } else {
        console.error('Error generating image:', imageResult.reason)
        setGeneratedImageUrl('') // clear or keep a placeholder
      }

    } catch (error) {
      console.error('Unexpected error during generation:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  const publishNow = async () => {
    if (!generatedContent.trim()) {
      toast.error('Gere ou escreva um conteúdo antes de publicar.')
      return
    }

    await createPost.mutateAsync({
      content: generatedContent,
      imageUrl: generatedImageUrl || null,
      hashtags: generatedHashtags,
      platform: normalizedPlatform,
      mode: 'published',
      accountId: selectedAccountId || undefined,
      assetId: selectedAssetId || undefined,
    })
  }

  const schedulePost = async () => {
    if (!scheduleDate || !scheduleTime) {
      toast.error('Escolha data e horário para agendar.')
      return
    }

    if (!generatedContent.trim()) {
      toast.error('Gere ou escreva um conteúdo antes de agendar.')
      return
    }

    const scheduleDateTime = new Date(`${scheduleDate}T${scheduleTime}`)
    await createPost.mutateAsync({
      content: generatedContent,
      imageUrl: generatedImageUrl || null,
      hashtags: generatedHashtags,
      platform: normalizedPlatform,
      mode: 'scheduled',
      scheduleTime: scheduleDateTime.toISOString(),
      accountId: selectedAccountId || undefined,
      assetId: selectedAssetId || undefined,
    })
  }

  const saveDraft = async () => {
    if (!generatedContent.trim()) {
      toast.error('Nada para salvar ainda.')
      return
    }

    await createPost.mutateAsync({
      content: generatedContent,
      imageUrl: generatedImageUrl || null,
      hashtags: generatedHashtags,
      platform: normalizedPlatform,
      mode: 'draft',
      accountId: selectedAccountId || undefined,
      assetId: selectedAssetId || undefined,
    })
  }

  const renderPreview = () => {
    if (!generatedContent) return null;

    if (platform === 'instagram') {
      return (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden max-w-sm mx-auto shadow-sm">
          {/* IG Header */}
          <div className="flex items-center justify-between p-3 border-b border-gray-100">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 p-[2px]">
                <div className="w-full h-full bg-white rounded-full border-2 border-white flex items-center justify-center overflow-hidden">
                  <span className="text-[10px] font-bold">AC</span>
                </div>
              </div>
              <span className="text-sm font-semibold">sua.marca</span>
            </div>
            <MoreHorizontal className="h-5 w-5 text-gray-500" />
          </div>
          
          {/* IG Image */}
          <div className="bg-gray-100 aspect-square flex items-center justify-center relative overflow-hidden">
            {generatedImageUrl ? (
              <img src={generatedImageUrl} alt="Generated" className="w-full h-full object-cover" />
            ) : (
              <Sparkles className="h-10 w-10 text-gray-300" />
            )}
          </div>

          {/* IG Actions */}
          <div className="p-3">
            <div className="flex justify-between items-center mb-3">
              <div className="flex space-x-4">
                <ThumbsUp className="h-6 w-6 text-gray-900" />
                <MessageCircle className="h-6 w-6 text-gray-900" />
                <Share2 className="h-6 w-6 text-gray-900" />
              </div>
              <Bookmark className="h-6 w-6 text-gray-900" />
            </div>
            
            {/* IG Caption */}
            <div className="text-sm">
              <span className="font-semibold mr-2">sua.marca</span>
              <span className="whitespace-pre-wrap">{generatedContent}</span>
              {generatedHashtags.length > 0 && (
                <div className="mt-1 text-blue-800">
                  {generatedHashtags.join(' ')}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Default to LinkedIn style
    return (
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        {/* LI Header */}
        <div className="flex items-start p-4">
          <div className="w-12 h-12 rounded-full bg-gray-200 mr-3 flex-shrink-0 flex items-center justify-center overflow-hidden">
            <span className="text-gray-500 font-bold">AC</span>
          </div>
          <div className="flex-1">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-bold text-gray-900 hover:text-blue-600 hover:underline cursor-pointer">Sua Marca</h3>
                <p className="text-xs text-gray-500">Inovando sempre</p>
                <p className="text-xs text-gray-400 flex items-center">Agora mesmo • 🌐</p>
              </div>
              <MoreHorizontal className="h-5 w-5 text-gray-500 cursor-pointer hover:bg-gray-100 rounded-full" />
            </div>
          </div>
        </div>
        
        {/* LI Content */}
        <div className="px-4 pb-2 text-sm text-gray-900 whitespace-pre-wrap">
          {generatedContent}
          {generatedHashtags.length > 0 && (
            <div className="mt-3 text-blue-600 font-medium hover:underline cursor-pointer">
              {generatedHashtags.join(' ')}
            </div>
          )}
        </div>

        {/* LI Image */}
        {generatedImageUrl && (
          <div className="mt-2 bg-gray-100 max-h-96 flex items-center justify-center overflow-hidden">
            <img src={generatedImageUrl} alt="Generated" className="w-full object-contain max-h-96" />
          </div>
        )}

        {/* LI Actions */}
        <div className="px-4 py-2 border-t border-gray-100 mt-2">
          <div className="flex justify-between items-center text-gray-500 text-sm font-medium">
            <button className="flex items-center space-x-2 hover:bg-gray-100 px-3 py-2 rounded-md transition-colors">
              <ThumbsUp className="h-5 w-5" />
              <span className="hidden sm:inline">Gostei</span>
            </button>
            <button className="flex items-center space-x-2 hover:bg-gray-100 px-3 py-2 rounded-md transition-colors">
              <MessageCircle className="h-5 w-5" />
              <span className="hidden sm:inline">Comentar</span>
            </button>
            <button className="flex items-center space-x-2 hover:bg-gray-100 px-3 py-2 rounded-md transition-colors">
              <Share2 className="h-5 w-5" />
              <span className="hidden sm:inline">Compartilhar</span>
            </button>
            <button className="flex items-center space-x-2 hover:bg-gray-100 px-3 py-2 rounded-md transition-colors">
              <Send className="h-5 w-5" />
              <span className="hidden sm:inline">Enviar</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Criar Conteúdo</h1>
        <p className="text-gray-600 mt-1">
          Use IA para gerar posts incríveis para suas redes sociais
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <Card className="border-purple-100">
          <CardHeader>
            <CardTitle>Configuração do Post</CardTitle>
            <CardDescription>
              Descreva o que você quer publicar
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="prompt">Sobre o que você quer falar?</Label>
              <Textarea
                id="prompt"
                placeholder="Ex: Dicas de produtividade para profissionais de tecnologia..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                className="resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="platform">Plataforma</Label>
                <Select value={platform} onValueChange={setPlatform}>
                    <SelectTrigger id="platform">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="facebook">Facebook</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tone">Tom da Mensagem</Label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger id="tone">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Profissional</SelectItem>
                    <SelectItem value="casual">Casual</SelectItem>
                    <SelectItem value="inspirational">Inspirador</SelectItem>
                    <SelectItem value="educational">Educacional</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="account">Conta conectada</Label>
                <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                  <SelectTrigger id="account">
                    <SelectValue placeholder="Selecione uma conta" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableAccounts.length ? (
                      availableAccounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.username}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-account" disabled>
                        Nenhuma conta conectada
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="asset">Destino de publicação</Label>
                <Select value={selectedAssetId} onValueChange={setSelectedAssetId}>
                  <SelectTrigger id="asset">
                    <SelectValue placeholder="Selecione um destino" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableAssets.length ? (
                      availableAssets.map((asset) => (
                        <SelectItem key={asset.id} value={asset.id}>
                          {asset.name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-asset" disabled>
                        Sem destino sincronizado
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button 
              onClick={generateContent} 
              disabled={isGenerating || !prompt.trim()}
              className="w-full"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Gerando...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Gerar com IA
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Preview Section */}
        <Card className="border-purple-100">
          <CardHeader>
            <CardTitle>Pré-visualização</CardTitle>
            <CardDescription>
              Veja como seu post ficará
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {generatedContent ? (
              <>
                {/* Content Preview using new Realistic components */}
                <div className="bg-gray-50 rounded-xl p-4 md:p-6 flex justify-center items-start">
                  {renderPreview()}
                </div>

                {/* Action Buttons */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <Button onClick={publishNow} className="w-full" disabled={createPost.isPending}>
                    <Send className="h-4 w-4 mr-2" />
                    Publicar Agora
                  </Button>
                  <Button variant="outline" onClick={saveDraft} className="w-full" disabled={createPost.isPending}>
                    Salvar como Rascunho
                  </Button>
                  
                  {/* Schedule Section */}
                  <div className="space-y-3 bg-purple-50/50 p-4 rounded-xl border border-purple-100">
                    <div className="flex justify-between items-center mb-1">
                      <h4 className="text-sm font-semibold text-purple-900 flex items-center">
                        <Calendar className="h-4 w-4 mr-2 text-purple-600" />
                        Agendamento Inteligente
                      </h4>
                      <span className="text-xs bg-purple-200 text-purple-800 px-2 py-0.5 rounded-full font-medium">Recomendado: Amanhã às 10h</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="schedule-date" className="text-xs text-gray-600">Data</Label>
                        <Input
                          id="schedule-date"
                          type="date"
                          value={scheduleDate}
                          onChange={(e) => setScheduleDate(e.target.value)}
                          min={format(new Date(), 'yyyy-MM-dd')}
                          className="bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="schedule-time" className="text-xs text-gray-600">Horário</Label>
                        <Input
                          id="schedule-time"
                          type="time"
                          value={scheduleTime}
                          onChange={(e) => setScheduleTime(e.target.value)}
                          className="bg-white"
                        />
                      </div>
                    </div>
                    
                    <Button 
                      variant="outline" 
                      onClick={schedulePost}
                      disabled={!scheduleDate || !scheduleTime || createPost.isPending}
                      className="w-full border-purple-200 text-purple-700 hover:bg-purple-100"
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      Agendar Post
                    </Button>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-sm leading-6 text-slate-600">
                    <p className="font-medium text-slate-900">Contas disponíveis para `{normalizedPlatform}`</p>
                    <p className="mt-1">
                      {availableAccounts.length} conta(s) configurada(s) e {availableAssets.length} destino(s) sincronizado(s).
                    </p>
                    <p className="mt-1">Se não houver conta, o post ainda será salvo, mas você receberá um aviso para concluir a conexão em `Contas`.</p>
                    <p className="mt-1">Ao escolher um destino, o scheduler já guarda o alvo de publicação no backend operacional.</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="h-8 w-8 text-gray-300" />
                </div>
                <p className="font-medium text-gray-500">Gere conteúdo com IA para ver a pré-visualização aqui</p>
                <p className="text-sm mt-1">A mágica acontece quando você clica em Gerar.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tips Section */}
      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle>Dicas para Melhores Resultados</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-purple-50 rounded-lg p-4">
              <h3 className="font-medium text-purple-900 mb-2">Seja Específico</h3>
              <p className="text-sm text-purple-700">
                Descreva exatamente o tema e o público-alvo do seu post.
              </p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4">
              <h3 className="font-medium text-blue-900 mb-2">Use Palavras-chave</h3>
              <p className="text-sm text-blue-700">
                Inclua termos relevantes para otimizar o alcance do seu conteúdo.
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <h3 className="font-medium text-green-900 mb-2">Personalize</h3>
              <p className="text-sm text-green-700">
                Sempre revise e personalize o conteúdo gerado antes de publicar.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
