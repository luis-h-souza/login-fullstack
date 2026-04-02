# 📚 Índice de Arquivos - Resumos Detalhados

## 🔑 API - usuarios
1. [**usuarioService.js**](#usuarioService) - Lógica de negócio para gerenciamento de usuários, autenticação e segurança
2. [**usuarioController.js**](#usuarioController) - Controllers que lidam com requisições HTTP relacionadas a usuários, validação e respostas
3. [**usuarioRoutes.js**](#usuarioRoutes) - Definição das rotas HTTP para usuários, aplicação de middlewares de autenticação e controle de acesso


<a id="usuarioService"></a>

#### O arquivo `usuarioService.js` contém toda a lógica de negócio relacionada a usuários, autenticação e segurança. Ele é a camada intermediária entre os controllers (que recebem as requisições) e o banco de dados (via Knex.js).

Ele é a **camada de serviço** para gerenciar usuários no backend. Ele concentra toda a lógica de negócio relacionada a usuários e autenticação.

## 📋 Estrutura Geral

O arquivo exporta funções que são chamadas pelos **controllers** e usam o banco de dados diretamente através da variável `db` (Knex.js).

## 👤 Funções de Usuários

| Função | O que faz |
|--------|-----------|
| `listarUsuarios()` | Busca todos os usuários no banco |
| `buscarUsuario(id)` | Busca um usuário específico por ID |
| `buscarPorEmail(email)` | Busca usuário pelo e-mail |
| `criarUsuario(dados)` | Cria novo usuário (hash a senha) |
| `atualizarUsuario(id, dados)` | Atualiza dados do usuário |
| `ativarUsuario(id)` | Marca usuário como ativo (ativo: 1) |
| `desativarUsuario(id)` | Marca usuário como inativo (ativo: 0) |
| `deletarUsuario(id)` | Remove usuário do banco |

## 🔐 Funções de Tokens (Autenticação)

| Função | O que faz |
|--------|-----------|
| `buscarPorToken(token)` | Busca um token no banco |
| `verificarTokenAtivacao(token, email)` | Verifica se um token de ativação é válido |
| `verificarTokenSenha(token, email)` | Verifica se um token de recuperação de senha é válido |
| `marcarTokenComoUsado(id)` | Marca token como utilizado |
| `salvarToken(dados)` | Cria um novo token |
| `gerarTokenAutenticacao(id, email, admin, req)` | **Gera JWT para login** - cria token de sessão com validade de 1 hora |
| `verificarTokenAutenticacao(jti)` | Valida se um JWT é legítimo e não foi revogado |
| `revogarToken(jti)` | Invalida um token (logout) |

## ⚠️ Funções de Segurança

| Função | O que faz |
|--------|-----------|
| `incluirViolacao(req, motivo)` | Registra tentativas suspeitas (força bruta, acesso não autorizado, etc.) |

## 🔑 Padrões Usados

1. **Transações**: Usa `executarTransacao()` para garantir que operações críticas no BD sejam íntegras
2. **Hash de Senha**: Implementa `criarHash()` para criptografar senhas antes de salvar
3. **JWT**: Usa `gerarToken()` para criar tokens de autenticação seguros
4. **Tratamento de Erros**: Retorna objetos padronizados com `{ status, mensagem, erro }`

## 📝 Exemplo de Fluxo

Quando um usuário **faz login**:
1. Controller chama `buscarPorEmail()` para encontrar o usuário
2. Compara a senha fornecida com o hash armazenado
3. Se válido, chama `gerarTokenAutenticacao()` que:
   - Cria um JWT com dados do usuário
   - Salva a sessão no banco (tabela `usuariostokenssessao`)
   - Atualiza `ultimoAcesso`
   - Retorna o token


<br><hr><br>
<a id="usuarioController"></a>

#### O arquivo `usuarioController.js` contém as funções que lidam diretamente com as requisições HTTP relacionadas a usuários. Ele é responsável por receber as requisições, validar os dados, chamar as funções do serviço (`usuarioService.js`) e retornar respostas ao cliente.

Ele é o **controller de usuários** — atua como intermediário entre as **rotas HTTP** e o **serviço**. Ele recebe as requisições, valida dados, chama funções do serviço e retorna respostas ao cliente.

## 🔐 Funções de Validação de Senha

| Função | O que faz |
|--------|-----------|
| `pontuacaoSenha(senha, opcoes)` | Calcula a força da senha em pontos (0-100) |
| `validarSenha(senha)` | Verifica se senha tem força > 75 pontos |

A senha deve ter no mínimo 8 caracteres e atender aos requisitos: letras minúsculas, maiúsculas, números e caracteres especiais.

## 📧 Funções de E-mail

| Função | O que faz |
|--------|-----------|
| `emailAtivacao(email, idUsuario)` | Gera token único e envia e-mail de ativação com link que expira em **1 dia** |
| `emailRedefinicaoSenha(email, id, nome)` | Gera token e envia e-mail para recuperar senha (expira em **1 hora**) |

## 👤 APIs de Usuário

| Endpoint | O que faz |
|----------|-----------|
| `listarUsuarios()` | GET - Lista todos (apenas ADMINs) |
| `buscarUsuario(id)` | GET - Busca 1 usuário (ADMIN ou ele mesmo) |
| `criarUsuario()` | POST - Cadastra novo usuário |
| `atualizarUsuario(id)` | PUT - Atualiza dados, email ou senha |
| `ativarUsuario()` | POST - Ativa conta via token do e-mail |
| `desativarUsuario(id)` | POST - Desativa usuário |
| `deletarUsuario(id)` | DELETE - Remove usuário (apenas ADMIN) |
| `gerarNovoTokenUsuario()` | POST - Reenvia e-mail de ativação |

## 🔑 APIs de Autenticação

| Endpoint | O que faz |
|----------|-----------|
| `loginUsuario()` | POST - Autentica e gera JWT |
| `logoutUsuario()` | POST - Revoga JWT (finaliza sessão) |
| `solicitarRedefinirSenha()` | POST - Envia e-mail de recuperação |
| `redefinirSenha()` | POST - Altera senha via token |

## 🛡️ Fluxo de Login (Exemplo Completo)

```
1. Cliente envia email + senha
2. loginUsuario() valida:
   - Email existe? ✓
   - Hash da senha bate? ✓
   - Conta ativada? ✓
   - Conta não banida? ✓
3. Chama service.gerarTokenAutenticacao()
4. Retorna JWT para o cliente
```

## 📋 Fluxo de Cadastro

```
1. Cliente envia: nome, email, senha, etc.
2. criarUsuario() valida:
   - Dados não vazios? ✓
   - Schema válido (listaSchemas)? ✓
   - Senha atende requisitos? ✓
   - Email já não existe? ✓
3. Chama service.criarUsuario() (cria user inativo)
4. Envia emailAtivacao() com token de 24h
5. Se email falhar → deleta usuário e avisa
```

## 🔒 Controle de Acesso

- **Operações que qualquer usuário faz em si mesmo**: buscar, atualizar próprios dados, desativar
- **Operações apenas de ADMIN**: listar todos, deletar, ativar/desativar outros
- O controller verifica: `usuarioLogado.id !== id && !usuarioLogado.admin`

## 📝 Validação de Operações

No `atualizarUsuario()`, há 3 tipos de operações:
- `editarEmail` → valida novo email, confirma senha atual
- `editarSenha` → valida nova senha, confirma senha atual
- Genérico → atualiza outros dados (nome, avatar, tema, etc.)

<br><hr><br>

<a id="usuarioRoutes"></a>

### O arquivo `usuarioRoutes.js` é responsável por definir as rotas HTTP relacionadas a usuários.

Ele define todas as **rotas (endpoints) da API de usuários** e aplica **middlewares de segurança** a cada uma.

## 📌 O que é este arquivo?

É um **roteador** que mapeia URLs para funções do controller. Também controla:
- Quem pode acessar cada rota (pública vs protegida)
- Pela colisão de requisições (rate limiting)
- Permissões (admin, autenticado, etc.)

## 🌐 Rotas Públicas (Sem Autenticação)

| Método | Rota | Controller | Proteção | O que faz |
|--------|------|-----------|----------|-----------|
| POST | `/usuarios` | `criarUsuario` | Rate Limit | Cadastra novo usuário |
| POST | `/usuarios/login` | `loginUsuario` | Rate Limit | Faz login e retorna JWT |
| POST | `/usuarios/ativar` | `ativarUsuario` | Rate Limit | Ativa conta via token de e-mail |
| POST | `/usuarios/novo-token` | `gerarNovoTokenUsuario` | Rate Limit | Reenvia e-mail de ativação |
| POST | `/usuarios/solicitar-senha` | `solicitarRedefinirSenha` | Rate Limit | Envia e-mail para recuperar senha |
| POST | `/usuarios/nova-senha` | `redefinirSenha` | Rate Limit | Define nova senha via token |

**`protegerRotaPublica`** — Limita tentativas para evitar força bruta (ex: máx 5 logins por minuto)

## 🔒 Rotas Protegidas (Requer JWT)

| Método | Rota | Controller | Middlewares | O que faz |
|--------|------|-----------|------------|-----------|
| GET | `/usuarios` | `listarUsuarios` | Auth + Admin | Lista TODOS os usuários |
| GET | `/usuarios/:id` | `buscarUsuario` | Auth | Busca 1 usuário (ele mesmo ou admin) |
| PUT | `/usuarios/:id` | `atualizarUsuario` | Auth | Atualiza dados do usuário |
| PATCH | `/usuarios/:id/desativar` | `desativarUsuario` | Auth | Desativa usuário |
| DELETE | `/usuarios/:id` | `deletarUsuario` | Auth + Admin | Deleta usuário (apenas admin) |
| POST | `/usuarios/logout` | `logoutUsuario` | Auth | Desfaz login/revoga JWT |

**`middlewareAutenticacao`** — Verifica se JWT é válido

**`middlewareUsuarioAdmin`** — Verifica se é admin

## 🔐 Fluxo de Segurança

```
Requisição chega
    ↓
[Rota pública?]
    ├→ SIM: protegerRotaPublica (rate limit)
    └→ NÃO: middlewareAutenticacao (valida JWT)
        ↓
        [Precisa ser admin?]
        ├→ SIM: middlewareUsuarioAdmin (verifica permissão)
        └→ NÃO: segue
        ↓
    Chama função do controller
```

## 📋 Exemplo de Requisição

**Login (rota pública):**
```
POST /usuarios/login
Body: { email: "user@mail.com", senha: "Senha123!" }
Rate limit protege contra força bruta
Retorna: { token: "eyJhbGc..." }
```

**Listar usuários (rota protegida + admin):**
```
GET /usuarios
Headers: Authorization: Bearer eyJhbGc...
Valida token → Verifica se é admin → Lista todos
```

**Buscar usuário (rota protegida, sem admin):**
```
GET /usuarios/5
Headers: Authorization: Bearer eyJhbGc...
Valida token → Permite se for ele mesmo OU admin
```
