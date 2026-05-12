import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Check, X } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly')

  const plans = [
    {
      name: 'Starter',
      description: 'Perfeito para começar',
      price: {
        monthly: 29,
        yearly: 290,
      },
      features: [
        'Até 10 posts por mês',
        '1 conta social',
        'Geração de conteúdo com IA',
        'Agendamento básico',
        'Analytics básicos',
        'Suporte por email',
      ],
      limitations: [
        'Sem posts ilimitados',
        'Sem múltiplas contas',
        'Sem analytics avançados',
      ],
      popular: false,
    },
    {
      name: 'Professional',
      description: 'Ideal para profissionais',
      price: {
        monthly: 79,
        yearly: 790,
      },
      features: [
        'Posts ilimitados',
        'Até 5 contas sociais',
        'Geração avançada com IA',
        'Agendamento avançado',
        'Analytics completos',
        'Suporte prioritário',
        'Imagens com IA',
        'Hashtags inteligentes',
        'Exportação de relatórios',
      ],
      limitations: [],
      popular: true,
    },
    {
      name: 'Enterprise',
      description: 'Para grandes equipes',
      price: {
        monthly: 199,
        yearly: 1990,
      },
      features: [
        'Tudo do Professional',
        'Contas sociais ilimitadas',
        'Usuários ilimitados',
        'IA personalizada',
        'API completa',
        'Suporte 24/7',
        'Treinamento dedicado',
        'SLA garantido',
        'Integrações customizadas',
      ],
      limitations: [],
      popular: false,
    },
  ]

  const yearlyDiscount = 20

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">AC</span>
              </div>
              <span className="text-xl font-bold text-gray-900">AutoCreate AI</span>
            </div>
            <div className="flex space-x-4">
              <Link to="/auth/login">
                <Button variant="outline">Entrar</Button>
              </Link>
              <Link to="/auth/register">
                <Button>Cadastrar</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Planos e Preços
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Escolha o plano perfeito para suas necessidades de marketing de conteúdo. 
            Todos os planos incluem geração de conteúdo com IA.
          </p>

          {/* Billing Toggle */}
          <div className="flex justify-center items-center space-x-4 mb-8">
            <span className={`text-sm ${billingCycle === 'monthly' ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
              Mensal
            </span>
            <button
              onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                billingCycle === 'yearly' ? 'bg-purple-600' : 'bg-gray-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  billingCycle === 'yearly' ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={`text-sm ${billingCycle === 'yearly' ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
              Anual
            </span>
            <Badge className="bg-green-100 text-green-800">
              Economize {yearlyDiscount}%
            </Badge>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {plans.map((plan) => (
            <Card 
              key={plan.name} 
              className={`relative border-2 ${
                plan.popular 
                  ? 'border-purple-600 shadow-xl scale-105' 
                  : 'border-gray-200 hover:border-purple-300'
              } transition-all duration-300`}
            >
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-purple-600 text-white">
                  Mais Popular
                </Badge>
              )}
              
              <CardHeader className="text-center pb-8">
                <CardTitle className="text-2xl font-bold text-gray-900">
                  {plan.name}
                </CardTitle>
                <CardDescription className="text-gray-600 mt-2">
                  {plan.description}
                </CardDescription>
                <div className="mt-6">
                  <span className="text-4xl font-bold text-gray-900">
                    ${billingCycle === 'monthly' ? plan.price.monthly : plan.price.yearly}
                  </span>
                  <span className="text-gray-600 ml-1">
                    /{billingCycle === 'monthly' ? 'mês' : 'ano'}
                  </span>
                </div>
                {billingCycle === 'yearly' && (
                  <p className="text-sm text-green-600 mt-2">
                    Economia de ${(plan.price.monthly * 12) - plan.price.yearly} por ano
                  </p>
                )}
              </CardHeader>

              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Recursos Incluídos:</h4>
                  <ul className="space-y-2">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start space-x-2">
                        <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {plan.limitations.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">Limitações:</h4>
                    <ul className="space-y-2">
                      {plan.limitations.map((limitation) => (
                        <li key={limitation} className="flex items-start space-x-2">
                          <X className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-500">{limitation}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <Link to="/auth/register" className="block">
                  <Button 
                    className={`w-full ${
                      plan.popular 
                        ? 'bg-purple-600 hover:bg-purple-700' 
                        : 'bg-gray-900 hover:bg-gray-800'
                    }`}
                  >
                    Começar Agora
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Features Comparison */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-12">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">
            Comparação de Recursos
          </h2>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-900">Recursos</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900">Starter</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900">Professional</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900">Enterprise</th>
                </tr>
              </thead>
              <tbody>
                {[
                  'Geração de conteúdo com IA',
                  'Agendamento de posts',
                  'Analytics básicos',
                  'Multiplataforma',
                  'Imagens com IA',
                  'Hashtags inteligentes',
                  'Relatórios exportáveis',
                  'Suporte prioritário',
                  'API de integração',
                  'Usuários ilimitados',
                ].map((feature) => (
                  <tr key={feature} className="border-b border-gray-100">
                    <td className="py-3 px-4 text-gray-700">{feature}</td>
                    <td className="py-3 px-4 text-center">
                      <Check className="h-5 w-5 text-green-500 mx-auto" />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Check className="h-5 w-5 text-green-500 mx-auto" />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Check className="h-5 w-5 text-green-500 mx-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">
            Perguntas Frequentes
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                q: 'Posso cancelar a qualquer momento?',
                a: 'Sim, você pode cancelar sua assinatura a qualquer momento. O acesso continuará até o final do período pago.'
              },
              {
                q: 'Há um período de teste gratuito?',
                a: 'Sim, todos os planos incluem um teste gratuito de 14 dias. Não é necessário cartão de crédito.'
              },
              {
                q: 'Posso mudar de plano depois?',
                a: 'Sim, você pode fazer upgrade ou downgrade do seu plano a qualquer momento.'
              },
              {
                q: 'Como funciona a geração de conteúdo com IA?',
                a: 'Nossa IA analisa seu nicho, público-alvo e tendências para criar conteúdo relevante e envolvente.'
              },
            ].map((faq) => (
              <div key={faq.q}>
                <h3 className="font-semibold text-gray-900 mb-2">{faq.q}</h3>
                <p className="text-gray-600 text-sm">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg p-8 text-white">
          <h2 className="text-3xl font-bold mb-4">
            Pronto para Revolucionar seu Marketing?
          </h2>
          <p className="text-lg mb-6 opacity-90">
            Comece seu teste gratuito de 14 dias hoje mesmo. 
            Sem compromisso, cancele quando quiser.
          </p>
          <Link to="/auth/register">
            <Button size="lg" variant="secondary" className="bg-white text-purple-600 hover:bg-gray-100">
              Começar Teste Gratuito
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
