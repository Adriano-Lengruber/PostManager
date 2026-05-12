import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Flame, ThumbsUp, MessageCircle, Share2, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useContentGenerationStore } from '@/stores'

// Mock data for viral posts
const TRENDING_POSTS = [
  {
    id: 1,
    platform: 'LinkedIn',
    author: 'João Silva - Tech Lead',
    content: 'Acredite ou não, a inteligência artificial não vai substituir os programadores. Ela vai substituir os programadores que não usam inteligência artificial. Hoje implementamos Copilot em toda a equipe e a produtividade aumentou 40% em apenas duas semanas. O segredo não é ter medo da ferramenta, mas aprender a ser o mestre dela.',
    engagement: { likes: 12450, comments: 890, shares: 3200 },
    niche: 'Tecnologia & Carreira',
    viralScore: 98
  },
  {
    id: 2,
    platform: 'Instagram',
    author: 'Maria Marketing',
    content: '3 Erros que estão matando o seu engajamento em 2024 🚫\n1️⃣ Postar sem consistência (O algoritmo odeia fantasmas)\n2️⃣ Ignorar os primeiros 30 minutos do post\n3️⃣ Fazer CTAs confusos\n\nSalva esse post para não esquecer na hora de criar seu próximo conteúdo! 💾✨',
    engagement: { likes: 45000, comments: 1200, shares: 8900 },
    niche: 'Marketing Digital',
    viralScore: 95
  },
  {
    id: 3,
    platform: 'Facebook',
    author: 'Empreendedores BR',
    content: 'Comecei meu negócio na garagem de casa com R$ 500 reais. Hoje faturamos múltiplos 7 dígitos. A lição mais importante que aprendi? Feito é melhor que perfeito. Pare de esperar o momento ideal para lançar sua ideia. O momento ideal é agora.',
    engagement: { likes: 23000, comments: 3400, shares: 15000 },
    niche: 'Empreendedorismo',
    viralScore: 92
  }
];

export default function TrendsPage() {
  const navigate = useNavigate()
  // Assuming the store has a way to pre-fill the prompt, if not we will just pass via state or localStorage, 
  // but using the store if possible. Let's check if the store has setPrompt. 
  // Wait, I should probably check the store first.
  
  const handleUseAsReference = (postContent: string) => {
    // For now, let's use localStorage to pass the initial prompt, or if the store supports it, we'd use it.
    // We'll pass it via sessionStorage to be picked up by the CreateContentPage
    sessionStorage.setItem('trend_reference', postContent);
    navigate('/app/create');
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <Flame className="mr-2 text-orange-500" />
            Trend Catcher
          </h1>
          <p className="text-gray-600 mt-1">
            Descubra os posts mais virais do seu nicho e use-os como referência para a IA recriar com a sua voz.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {TRENDING_POSTS.map((post) => (
          <Card key={post.id} className="border-orange-100 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start mb-2">
                <Badge variant={post.platform === 'LinkedIn' ? 'default' : post.platform === 'Instagram' ? 'destructive' : 'secondary'}>
                  {post.platform}
                </Badge>
                <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                  Score: {post.viralScore}
                </Badge>
              </div>
              <CardTitle className="text-lg">{post.author}</CardTitle>
              <CardDescription>{post.niche}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 text-sm whitespace-pre-wrap line-clamp-5">
                "{post.content}"
              </p>
              
              <div className="flex items-center gap-4 mt-4 text-sm text-gray-500">
                <div className="flex items-center">
                  <ThumbsUp className="w-4 h-4 mr-1" />
                  {post.engagement.likes.toLocaleString('pt-BR')}
                </div>
                <div className="flex items-center">
                  <MessageCircle className="w-4 h-4 mr-1" />
                  {post.engagement.comments.toLocaleString('pt-BR')}
                </div>
                <div className="flex items-center">
                  <Share2 className="w-4 h-4 mr-1" />
                  {post.engagement.shares.toLocaleString('pt-BR')}
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                onClick={() => handleUseAsReference(post.content)} 
                className="w-full bg-gradient-to-r from-orange-500 to-purple-600 hover:from-orange-600 hover:to-purple-700 border-0"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Usar como Referência
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
