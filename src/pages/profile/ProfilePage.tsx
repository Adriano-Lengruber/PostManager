import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  User, 
  Mail, 
  Calendar, 
  Settings, 
  Save,
  Edit3,
  Linkedin,
  Instagram,
  Facebook,
  Twitter,
  Check,
  X,
  Sparkles
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useAuthStore, useSettingsStore } from '@/stores'

export default function ProfilePage() {
  const { user } = useAuthStore()
  const { brandVoice, setBrandVoice } = useSettingsStore()
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    bio: 'Profissional de tecnologia apaixonado por inovação e marketing digital. Compartilhando insights e experiências para ajudar outros profissionais a crescerem em suas carreiras.',
    company: 'Tech Innovators',
    role: 'Marketing Manager',
    website: 'https://linkedin.com/in/joao-silva',
    brandVoice: brandVoice,
  })

  const [socialAccounts] = useState([
    {
      id: '1',
      platform: 'LinkedIn',
      username: '@joaosilva',
      connected: true,
      followers: 1234,
      posts: 89,
      color: 'bg-blue-500',
      icon: Linkedin,
    },
    {
      id: '2',
      platform: 'Instagram',
      username: '@joaosilva.dev',
      connected: true,
      followers: 856,
      posts: 156,
      color: 'bg-pink-500',
      icon: Instagram,
    },
    {
      id: '3',
      platform: 'Facebook',
      username: 'João Silva',
      connected: false,
      followers: 0,
      posts: 0,
      color: 'bg-indigo-500',
      icon: Facebook,
    },
    {
      id: '4',
      platform: 'Twitter',
      username: '@joaosilva',
      connected: false,
      followers: 0,
      posts: 0,
      color: 'bg-sky-500',
      icon: Twitter,
    },
  ])

  const handleSave = () => {
    // Implement save logic
    setBrandVoice(formData.brandVoice)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setIsEditing(false)
    // Reset form data
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      bio: 'Profissional de tecnologia apaixonado por inovação e marketing digital...',
      company: 'Tech Innovators',
      role: 'Marketing Manager',
      website: 'https://linkedin.com/in/joao-silva',
      brandVoice: brandVoice,
    })
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Perfil</h1>
        <p className="text-gray-600 mt-1">
          Gerencie suas informações e contas sociais
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Info */}
        <div className="lg:col-span-2">
          <Card className="border-purple-100">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Informações Pessoais</CardTitle>
                  <CardDescription>
                    Atualize suas informações de perfil
                  </CardDescription>
                </div>
                {!isEditing && (
                  <Button onClick={() => setIsEditing(true)} size="sm">
                    <Edit3 className="h-4 w-4 mr-2" />
                    Editar
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditing ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <textarea
                      id="bio"
                      value={formData.bio}
                      onChange={(e) => handleInputChange('bio', e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="company">Empresa</Label>
                      <Input
                        id="company"
                        value={formData.company}
                        onChange={(e) => handleInputChange('company', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role">Cargo</Label>
                      <Input
                        id="role"
                        value={formData.role}
                        onChange={(e) => handleInputChange('role', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="website">Website</Label>
                    <Input
                      id="website"
                      type="url"
                      value={formData.website}
                      onChange={(e) => handleInputChange('website', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="brandVoice" className="flex items-center text-purple-700 font-semibold">
                      <Sparkles className="w-4 h-4 mr-2" />
                      Tom de Voz da Marca (Brand Voice)
                    </Label>
                    <p className="text-xs text-gray-500 mb-2">Instruções para a Inteligência Artificial sobre como escrever seus posts.</p>
                    <textarea
                      id="brandVoice"
                      value={formData.brandVoice}
                      onChange={(e) => handleInputChange('brandVoice', e.target.value)}
                      rows={4}
                      placeholder="Ex: Tom profissional, inspirador, usando jargões de tech e emojis de foguete."
                      className="w-full px-3 py-2 border border-purple-200 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-purple-50/50"
                    />
                  </div>

                  <div className="flex space-x-2">
                    <Button onClick={handleSave}>
                      <Save className="h-4 w-4 mr-2" />
                      Salvar
                    </Button>
                    <Button variant="outline" onClick={handleCancel}>
                      <X className="h-4 w-4 mr-2" />
                      Cancelar
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-600">Nome</p>
                      <p className="font-medium text-gray-900">{formData.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Email</p>
                      <p className="font-medium text-gray-900">{formData.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Bio</p>
                      <p className="text-gray-900">{formData.bio}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Empresa</p>
                        <p className="font-medium text-gray-900">{formData.company}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Cargo</p>
                        <p className="font-medium text-gray-900">{formData.role}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Website</p>
                      <a href={formData.website} className="text-purple-600 hover:text-purple-700 font-medium">
                        {formData.website}
                      </a>
                    </div>
                    
                    <div className="mt-6 p-4 bg-purple-50 rounded-xl border border-purple-100">
                      <h4 className="text-sm font-semibold text-purple-900 flex items-center mb-2">
                        <Sparkles className="w-4 h-4 mr-2" />
                        Brand Voice Ativo
                      </h4>
                      <p className="text-sm text-purple-800 italic">
                        "{formData.brandVoice}"
                      </p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Account Stats */}
        <div>
          <Card className="border-purple-100">
            <CardHeader>
              <CardTitle>Estatísticas da Conta</CardTitle>
              <CardDescription>
                Resumo da sua atividade
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-3 p-3 bg-purple-50 rounded-lg">
                <Calendar className="h-5 w-5 text-purple-600" />
                <div>
                  <p className="text-sm text-gray-600">Membro desde</p>
                  <p className="font-medium text-gray-900">
                    {format(new Date('2024-01-01'), 'MMMM yyyy', { locale: ptBR })}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Posts Publicados</span>
                  <Badge variant="secondary">89</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Posts Agendados</span>
                  <Badge variant="secondary">12</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Engajamento Total</span>
                  <Badge variant="secondary">2.4K</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Plano Atual</span>
                  <Badge className="bg-purple-100 text-purple-800">Premium</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Social Accounts */}
      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle>Contas Sociais</CardTitle>
          <CardDescription>
            Gerencie suas contas conectadas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {socialAccounts.map((account) => (
              <div key={account.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 rounded-lg ${account.color} flex items-center justify-center`}>
                      <account.icon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{account.platform}</h3>
                      <p className="text-sm text-gray-600">{account.username}</p>
                    </div>
                  </div>
                  {account.connected ? (
                    <Badge className="bg-green-100 text-green-800">
                      <Check className="h-3 w-3 mr-1" />
                      Conectado
                    </Badge>
                  ) : (
                    <Badge variant="outline">Desconectado</Badge>
                  )}
                </div>

                {account.connected && (
                  <div className="grid grid-cols-2 gap-4 mb-3 text-sm">
                    <div>
                      <p className="text-gray-600">Seguidores</p>
                      <p className="font-semibold text-gray-900">
                        {account.followers.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">Posts</p>
                      <p className="font-semibold text-gray-900">{account.posts}</p>
                    </div>
                  </div>
                )}

                <div className="flex space-x-2">
                  {account.connected ? (
                    <>
                      <Button variant="outline" size="sm" className="flex-1">
                        <Settings className="h-3 w-3 mr-1" />
                        Configurar
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1 text-red-600">
                        <X className="h-3 w-3 mr-1" />
                        Desconectar
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" className="w-full">
                      Conectar
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Settings */}
      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle>Configurações da Conta</CardTitle>
          <CardDescription>
            Gerencie preferências e segurança
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 border border-gray-200 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Notificações por Email</p>
                <p className="text-sm text-gray-600">Receba atualizações sobre seus posts</p>
              </div>
              <Button variant="outline" size="sm">Ativado</Button>
            </div>

            <div className="flex justify-between items-center p-3 border border-gray-200 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Modo Escuro</p>
                <p className="text-sm text-gray-600">Ative o tema escro na plataforma</p>
              </div>
              <Button variant="outline" size="sm">Desativado</Button>
            </div>

            <div className="flex justify-between items-center p-3 border border-gray-200 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Autenticação em Duas Etapas</p>
                <p className="text-sm text-gray-600">Adicione uma camada extra de segurança</p>
              </div>
              <Button variant="outline" size="sm">Ativar</Button>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <Button variant="destructive" size="sm">
                Excluir Conta
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
