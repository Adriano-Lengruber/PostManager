# 🧪 **GUIA DE EXECUÇÃO DOS TESTES AUTOMATIZADOS**

## 🚀 **EXECUTAR DIAGNÓSTICO RÁPIDO (5 minutos)**

```bash
# Rápido diagnóstico para identificar problemas principais
pnpm playwright test tests/diagnostico-rapido.spec.ts
```

---

## 🔍 **EXECUTAR TESTES COMPLETOS**

```bash
# Todos os testes de autenticação
pnpm playwright test tests/auth-complete.spec.ts

# Teste específico de login
pnpm playwright test tests/auth-complete.spec.ts -g "Login com credenciais VÁLIDAS"

# Teste específico de reset de senha  
pnpm playwright test tests/auth-complete.spec.ts -g "Reset de senha completo"

# Teste de timeout/travamento
pnpm playwright test tests/auth-complete.spec.ts -g "Teste de TIMEOUT"
```

---

## 📊 **VER RESULTADOS**

```bash
# Interface visual dos resultados
pnpm playwright show-report

# Ver logs detalhados
cat tests/tmp/console.json
cat tests/tmp/status.json

# Ver screenshots de falhas
ls -la test-results/*/
```

---

## 🎯 **TESTES CRIADOS**

### ✅ **Diagnóstico Rápido** (`diagnostico-rapido.spec.ts`)
- Verifica se aplicação está rodando
- Verifica conexão com Supabase
- Testa credenciais de teste
- Verifica reset de senha
- Gera relatório rápido

### ✅ **Testes Completos** (`auth-complete.spec.ts`)
- Login com credenciais válidas
- Login com credenciais inválidas  
- Reset de senha completo (captura o "circulo que para")
- Teste de timeout/travamento
- Logout e limpeza de sessão

---

## 📸 **ARQUIVOS GERADOS**

```
tests/
├── tmp/
│   ├── console.json          # Logs do console
│   ├── status.json           # Status do teste
│   ├── diagnostico-rapido.json  # Relatório rápido
│   └── *_logs.json          # Logs de cada teste
├── test-results/
│   └── */                   # Screenshots e vídeos de falhas
│       ├── test-failed-1.png
│       └── video.webm
```

---

## 🔧 **CONFIGURAR VARIÁVEIS DE TESTE**

Crie ou edite `.env` na raiz do projeto:

```bash
# Credenciais de teste (use valores que você SABE que funcionam)
TEST_EMAIL=seu-email@exemplo.com
TEST_PASSWORD=sua-senha-correta

# Configurações do Supabase (verifique se estão corretas)
VITE_SUPABASE_URL=sua-url-do-supabase
VITE_SUPABASE_ANON_KEY=sua-chave-anon
```

---

## 🚨 **PROBLEMAS COMUNS RESOLVIDOS**

### **Teste falha com "Invalid login credentials"**
- ✅ **Significa:** Suas credenciais de teste estão erradas
- ✅ **Solução:** Use credenciais que você SABE que funcionam

### **Reset de senha "circulo que para"**
- ✅ **Os testes agora capturam** exatamente onde o processo trava
- ✅ **Screenshots automáticos** mostram o estado travado
- ✅ **Logs detalhados** revelam o erro exato

### **Timeout de 15 segundos**
- ✅ **Teste específico** para verificar travamentos
- ✅ **Captura screenshots** do estado travado
- ✅ **Logs mostram** se foi timeout de rede ou código

---

## 🎉 **SUCESSO!**

**Você agora tem:**
- ✅ Scripts automatizados que capturam erros sozinhos
- ✅ Screenshots e vídeos de cada falha
- ✅ Logs detalhados com timestamps
- ✅ Testes que podem ser executados a qualquer momento
- ✅ **Nunca mais precisa testar manualmente no console!**

**Execute os testes e me diga o que encontraram!** 🚀