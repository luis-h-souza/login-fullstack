# Login Study — Frontend

Interface web do sistema de autenticação **Login Study**, construída com HTML, CSS e JavaScript puro (sem frameworks). Consome a API REST do backend localizado em `./server`.

---

## Estrutura de arquivos

```
client/
├── api.js                  # Módulo central de comunicação com a API
├── script.js               # Lógica da página de login
├── cadastrar.js            # Lógica da página de cadastro
├── dashboard.js            # Lógica do dashboard (área autenticada)
├── ativar.js               # Lógica de ativação de conta via e-mail
├── recuperar-senha.js      # Lógica de solicitação de recuperação de senha
├── nova-senha.js           # Lógica de redefinição de senha via e-mail
├── index.html              # Página de login
├── cadastrar.html          # Página de cadastro
├── dashboard.html          # Dashboard (área protegida)
├── ativar.html             # Página de ativação de conta
├── recuperar-senha.html    # Página de recuperação de senha
├── nova-senha.html         # Página de nova senha
├── style.css               # Estilos globais
└── assets/                 # Imagens e ícones
```

---

## Pré-requisitos

- Backend (`./server`) rodando na porta **3000**
- Servidor HTTP local para servir os arquivos (recomendado: **VS Code Live Server** na porta 5500)

> **Não abra os arquivos diretamente pelo sistema de arquivos (`file://`)** — as chamadas à API sofrerão bloqueio de CORS em alguns navegadores.

---

## Como rodar

### 1. Subir o backend

```bash
cd server
npm install
npm run dev
```

### 2. Servir o frontend

Abra a pasta `client/` no VS Code e clique em **Go Live** (extensão Live Server).

O frontend ficará disponível em: `http://127.0.0.1:5500/client/`

---

## Fluxos disponíveis

### Cadastro

1. Acesse `cadastrar.html`
2. Preencha nome, sobrenome, e-mail, senha e tema
3. Após o cadastro, um **e-mail de ativação** será enviado
4. Clique no link do e-mail para ativar a conta

**Requisitos de senha:** mínimo 8 caracteres, com letra maiúscula, minúscula, número e um símbolo entre `@$!%*#?&`

### Login

1. Acesse `index.html`
2. Informe e-mail e senha
3. Após autenticação, o token JWT é salvo no `localStorage` e você é redirecionado ao dashboard

### Dashboard (área autenticada)

O dashboard possui três seções acessíveis pelo menu lateral:

| Seção | Descrição |
|---|---|
| **Dashboard** | Exibe informações da conta: nome, e-mail, data de cadastro, status, tipo e tema |
| **Perfil** | Permite alterar nome e sobrenome |
| **Configurações** | Permite alterar a senha (requer a senha atual) |

O token é verificado a cada minuto. Se faltar menos de 60 segundos para expirar, o usuário é avisado e desconectado automaticamente.

### Recuperação de senha

1. Na tela de login, clique em **"Esqueci minha senha"**
2. Informe o e-mail cadastrado em `recuperar-senha.html`
3. Um link será enviado por e-mail
4. Clique no link — ele abre `nova-senha.html` com o token já preenchido
5. Defina a nova senha e faça login normalmente

### Ativação de conta

O link de ativação enviado por e-mail abre `ativar.html` automaticamente com os parâmetros necessários (`?token=...&email=...`). A página faz a chamada à API e exibe o resultado.

---

## Módulo de API (`api.js`)

Todas as chamadas HTTP passam pelo módulo `api.js`, que expõe o objeto global `window.Api`. Ele centraliza a URL base, os cabeçalhos e a leitura do token do `localStorage`.

```
Base URL: http://localhost:3000
```

| Método | Endpoint chamado | Autenticação |
|---|---|---|
| `Api.login(email, senha)` | `POST /usuarios/login` | Não |
| `Api.cadastrar(dados)` | `POST /usuarios` | Não |
| `Api.buscarUsuario(id)` | `GET /usuarios/:id` | Sim |
| `Api.atualizarUsuario(id, dados)` | `PUT /usuarios/:id` | Sim |
| `Api.logout()` | `POST /usuarios/logout` | Sim |
| `Api.ativarConta(token, email)` | `POST /usuarios/ativar` | Não |
| `Api.novoTokenAtivacao(email)` | `POST /usuarios/novo-token` | Não |
| `Api.solicitarRedefinicaoSenha(email)` | `POST /usuarios/solicitar-senha` | Não |
| `Api.redefinirSenha(token, email, senha)` | `POST /usuarios/nova-senha` | Não |

Todas as respostas seguem o formato:

```json
{
  "sucesso": true,
  "mensagem": "Descrição da operação",
  "dados": {}
}
```

---

## Autenticação

O token JWT é armazenado no `localStorage` sob a chave `token`. Ele contém:

| Campo | Descrição |
|---|---|
| `id` | ID do usuário |
| `email` | E-mail do usuário |
| `admin` | `true` se for administrador |
| `jti` | ID único da sessão |
| `exp` | Timestamp de expiração (1 hora) |

As páginas protegidas verificam o token na inicialização e redirecionam para o login caso ele esteja ausente ou expirado.

---

## Tecnologias

- HTML5 semântico
- CSS3 com variáveis customizadas (`--primary`, `--border`, etc.)
- JavaScript ES2020+ (async/await, optional chaining, `URLSearchParams`)
- Fonte: [Poppins](https://fonts.google.com/specimen/Poppins) via Google Fonts
