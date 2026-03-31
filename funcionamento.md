# 📚 Índice de Arquivos - Resumos Detalhados

## 🔑 Autenticação & Segurança
1. [**middleware.js**](#middleware) - Middlewares de segurança, autenticação JWT e autorização
2. [**rateLimiter.js**](#ratelimiter) - Proteção contra força bruta com Redis
3. [**cript.js**](#cript) - Hashing de senhas (bcrypt) e gerenciamento de JWT

## 📋 Validação & Schemas
4. [**listaSchema.js**](#listaschema) - Validação de dados com AJV
5. [**usuario.json**](#usuariojson) - Schema JSON para validação de usuários

## 🧹 Tarefas Automáticas (Cron Jobs)
6. [**limparSessoesExpiradas.js**](#limpar-sessoes) - Limpeza de sessões expiradas (04:00)
7. [**limparTokensExpirados.js**](#limpar-tokens) - Limpeza de tokens expirados (03:00)
8. [**limparViolacoesAcesso.js**](#limpar-violacoes) - Limpeza de violações antigas (05:00)

## 🛠️ Utilitários
9. [**bancoDados.js**](#bancodados) - Gerenciamento de transações no banco
10. [**generica.js**](#generica) - Funções genéricas (validação, datas, erros)
11. [**log.js**](#log) - Sistema de logging com Winston
12. [**mail.js**](#mail) - Envio de emails com Nodemailer
13. [**retornoHttp.js**](#retornohttp) - Padronização de respostas HTTP

---

## 🔐 Autenticação & Segurança

<a id="middleware"></a>

#### O arquivo `middleware.js` contém **3 middlewares de segurança** para autenticação e autorização. Vou explicar cada um:

## 1. `configurarMiddleware`
Configura as ferramentas básicas da aplicação:
- **Body Parser**: Converte o corpo das requisições em JSON
- **Trust Proxy**: Permite funcionar atrás de proxies (nginx, load balancers)
- **CORS**: Define quais origens podem acessar a API e quais métodos são permitidos (GET, POST, PUT, DELETE)

## 2. `middlewareAutenticacao`
É o **middleware principal de segurança**. Funciona assim:

```
1. Extrai o token JWT do header Authorization (formato: "Bearer TOKEN")
   ↓
2. Verifica se o token existe
   ↓
3. Decodifica e valida o token usando a função verificarToken()
   ↓
4. Busca a sessão no banco de dados (usuariosService.verificarTokenAutenticacao)
   ↓
5. Faz 2 validações de segurança:
   - Verifica se o IP é o mesmo (evita token roubado usado em outro lugar)
   - Verifica se o User-Agent é o mesmo (evita uso em outro navegador/dispositivo)
   ↓
6. Se passar em tudo, adiciona os dados do usuário (decoded)
   em req.user para uso nas rotas seguintes
```

**Se algo falhar**, registra uma violação de acesso (possível tentativa de ataque).

## 3. `middlewareUsuarioAdmin`
Verifica **permissões de administrador**:
- Busca o usuário no banco para confirmar se ainda é admin e está ativo
- Se não for admin ou inativo, registra violação e bloqueia a requisição
- Usado em rotas que apenas admins podem acessar

**Em resumo**: Esses middlewares formam uma camada de segurança em "cascata", validando token, origem, permissões e registrando tentativas suspeitas.

<br><hr><br>

<a id="ratelimiter"></a>

#### O arquivo `rateLimiter.js` implementa um **sistema de proteção contra ataques de força bruta** usando Redis. Funciona em camadas:

## Componentes

### 1. **Redis Client**
```javascript
const redisClient = new Redis();
```
Conecta a um banco Redis para armazenar contador de requisições por IP. Isto permite sincronizar limites entre múltiplos servidores.

### 2. **`limitarRequisicoesPublico`**
É o rate limiter principal com essas regras:
- **Janela**: 10 minutos
- **Limite**: Máximo 20 requisições por IP
- **Armazenamento**: Usa Redis (compartilhado entre servidores)
- **Se exceder o limite**:
  - Incrementa contador de violações no Redis (`ratelimit:violacoes:IP`)
  - Define expiração de 1 hora para esse contador
  - Registra a violação no banco de dados
  - Retorna erro 429 (Too Many Requests)

### 3. **`verificarPenalidade`** (Middleware adicional)
Funciona como uma **segunda camada de proteção**:
```
Verifica o contador de violações do IP
  ↓
Se >= 3 violações → Bloqueia por 1 hora
  ↓
Se < 3 → Deixa passar para o limitador principal
```

### 4. **`protegerRotaPublica`**
Combina os dois middlewares em ordem:
1. Primeira verifica penalidade (rejeição rápida se banido)
2. Depois aplica o rate limiter normal

## Fluxo de um Ataque

```
Usuário tenta acesso 1-2 vezes (OK) → Passa
Tenta 20 vezes em 10 min → Excede limite → Violação #1
Tenta novamente em 10 min → Excede novamente → Violação #2
Tenta terceira vez → Atinge 3 violações → BLOQUEADO por 1 hora
```

**Em resumo**: Protege rotas públicas (login, cadastro) contra força bruta, mantendo histórico de IPs suspeitos e bloqueando após múltiplas tentativas.

<br><hr><br>

<a id="listaSchema"></a>

### O arquivo `listaSchema.js` implementa **validação de dados JSON usando schemas**. Funciona assim:

## Componentes

### 1. **AJV (Another JSON Schema Validator)**
```javascript
const ajv = new Ajv({ removeAdditional: true });
```
- Biblioteca que valida dados contra um schema JSON
- `removeAdditional: true` remove propriedades extras que não estão no schema

### 2. **Schema de Usuário**
```javascript
const schemaUsuario = require('./usuario.json');
const validarUsuario = ajv.compile(schemaUsuario);
```
- Carrega o arquivo `usuario.json` que define as regras (tipos, campos obrigatórios, tamanho, etc)
- `compile()` cria uma função otimizada para validar dados contra essas regras

### 3. **`trataErrosSchema`** (Função principal)
Traduz erros técnicos do schema em mensagens amigáveis ao usuário:

**Erros que trata:**

| Erro                   | Descrição                                     |
| ---------------------- | --------------------------------------------- |
| `required`             | Campo obrigatório faltando                    |
| `type`                 | Tipo de dados incorreto (string, number, etc) |
| `enum`                 | Valor não está entre as opções permitidas     |
| `minLength`            | Texto muito curto                             |
| `maxLength`            | Texto muito longo                             |
| `pattern`              | Formato não respeita a regex (ex: email)      |
| `additionalProperties` | Campo extra não permitido                     |

**Exemplo de saída:**
```
Entrada: { email: 123 } // deveria ser string
Saída: "Tipo da propriedade 'email' precisa ser 'string'"
```

### 4. **Modo Debug**
Se `DEBUG=S` (variável de ambiente), mostra erros detalhados. Caso contrário, mostra genérico ("JSON Inválido"). Útil para proteger APIs abertas.

## Uso Típico
```javascript
// Em alguma rota:
if (!validarUsuario(dadosRecebidos)) {
  return trataErrosSchema(validarUsuario.errors, true);
}
```

**Em resumo**: Valida dados recebidos contra um schema e retorna mensagens de erro claras em português.

<br><hr><br>

<a id="usuario"></a>

### O arquivo `usuario.json` é um **JSON Schema** que define as regras de validação para dados de usuário. Funciona como um "contrato" para o que é aceito:

## Configuração Geral
```javascript
"type": "object"                    // Deve ser um objeto
"additionalProperties": false       // Proíbe campos extra não definidos
```

## Campos Permitidos

| Campo         | Tipo   | Regras                                                                     |
| ------------- | ------ | -------------------------------------------------------------------------- |
| **operacao**  | string | OBRIGATÓRIO. Pode ser: `incluir`, `editar`, `editarEmail`, `editarSenha`   |
| **email**     | string | Email válido (ex: algo@dominio.com), máx 100 caracteres                    |
| **senha**     | string | Mín 8 caracteres, máx 100. **Deve ter**: letra + número + símbolo especial |
| **tema**      | string | Pode ser: `system`, `dark` ou `light`                                      |
| **nome**      | string | Máx 30 caracteres                                                          |
| **sobreNome** | string | Máx 30 caracteres                                                          |
| **avatar**    | string | Texto livre (armazena caminho ou URL)                                      |

## Validações Condicionais (Smart!)

Diferentes campos são obrigatórios conforme a **operação**:

```
SE operacao == "incluir"
  ENTÃO obrigatório: email, senha, tema, nome, sobreNome
  (Criar novo usuário precisa de tudo)

SE operacao == "editar"
  ENTÃO obrigatório: nome, sobreNome
  (Atualizar perfil precisa de nome/sobrenome)

SE operacao == "editarEmail"
  ENTÃO obrigatório: email
  (Mudar email só precisa do novo email)

SE operacao == "editarSenha"
  ENTÃO obrigatório: senha
  (Mudar senha só precisa da nova senha)
```

## Exemplos Válidos/Inválidos

✅ **Válido** (incluir novo usuário):
```json
{
  "operacao": "incluir",
  "email": "usuario@email.com",
  "senha": "Senha@123",
  "tema": "dark",
  "nome": "João",
  "sobreNome": "Silva"
}
```

❌ **Inválido** (senha fraca):
```json
{
  "operacao": "incluir",
  "email": "usuario@email.com",
  "senha": "12345678",  // Sem letra e sem símbolo!
  "tema": "dark",
  "nome": "João",
  "sobreNome": "Silva"
}
```

❌ **Inválido** (campo extra):
```json
{
  "operacao": "editar",
  "nome": "João",
  "sobreNome": "Silva",
  "cpf": "123.456.789-00"  // Campo cpf não existe no schema!
}
```

**Em resumo**: Define exatamente quais dados são aceitos, suas limitações e quais campos são necessários dependendo da operação realizada.

<br><hr><br>

<a id="limparSessoesExpiradas"></a>

### O arquivo `limparSessoesExpiradas.js` é uma **tarefa agendada que limpa sessões expiradas do banco de dados**. Funciona assim:

## Componentes

### 1. **Agendamento com Cron**
```javascript
cron.schedule('0 4 * * *', ...)
```
- Executa **todos os dias às 04:00 da manhã** (Brasília)
- Usa fuso horário `America/Sao_Paulo`

**Formato Cron**: `0 4 * * *`
```
│ │ │ │ └─ Dia da semana (0-6, cualquier = *)
│ │ │ └─── Mês (1-12, cualquier = *)
│ │ └───── Dia do mês (1-31, cualquier = *)
│ └─────── Hora (0-23) → 4 é 04:00
└───────── Minuto (0-59) → 0
```

### 2. **Log com Timestamp**
```javascript
const agora = new Date().toISOString().slice(0, 19).replace('T', ' ');
console.log(`[${agora}] Iniciando limpeza...`);
```
Registra o horário de início (ex: `2026-03-30 04:00:00`)

### 3. **Transação no Banco**
```javascript
await db.transaction(async trx => {
  const resultado = await trx('usuariostokenssessao')
    .where('expiraEm', '<', db.fn.now())
    .orWhere('revogado', 1)
    .del();

  await trx.commit();
});
```

**O que faz:**
- Acessa a tabela `usuariostokenssessao`
- **Remove** sessões que atendem QUALQUER um dos critérios:
  - `expiraEm < agora` → Sessão expirada
  - `revogado = 1` → Sessão marcada como revogada (logout)
- `trx.commit()` confirma a transação (garante que tudo foi salvo)

### 4. **Tratamento de Erro**
```javascript
catch (erro) {
  console.error('Erro ao limpar sessões...:', erro);
}
```
Se algo falhar, registra no console mas continua executando (não mata a aplicação)

## Fluxo Completo

```
04:00 da manhã (Brasil)
    ↓
Inicia limpeza (log: "Iniciando...")
    ↓
Busca sessões expiradas OU revogadas
    ↓
Deleta todas encontradas
    ↓
Confirma inserção (commit)
    ↓
Log: "Sessões removidas: X"
    ↓
Próxima execução amanhã às 04:00
```

## Por que é importante?

- **Limpeza automática**: Remove "lixo" do banco sem intervenção manual
- **Segurança**: Revoga sessões dos usuários que fizeram logout
- **Performance**: Banco cresce menos com dados obsoletos
- **Horário estratégico**: 04:00 é quando há menos acessos

**Em resumo**: Task que roda automaticamente toda madrugada para remover sessões expiradas e revogadas do banco.

<br><hr><br>

<a id="limparTokensExpirados"></a>

### O arquvo `limparTokensExpirados.js` é uma **tarefa agendada que limpa tokens JWT expirados do banco de dados**. Muito parecido com o anterior, mas para tokens em vez de sessões:

## Componentes

### 1. **Agendamento com Cron**
```javascript
cron.schedule('0 3 * * *', ...)
```
- Executa **todos os dias às 03:00 da manhã** (Brasília)
- Uma hora **antes** da limpeza de sessões (que roda às 04:00)

**Cronologia:**
```
03:00 → Limpa tokens expirados (este arquivo)
04:00 → Limpa sessões expiradas (outro arquivo)
```

### 2. **Log com Timestamp**
```javascript
const agora = new Date().toISOString().slice(0, 19).replace('T', ' ');
console.log(`[${agora}] Iniciando limpeza de tokens...`);
```
Registra quando a tarefa iniciou

### 3. **Transação no Banco**
```javascript
await db.transaction(async trx => {
  const resultado = await trx('usuariostokens')
    .where('validadeToken', '<', db.fn.now())
    .del();

  await trx.commit();
});
```

**O que faz:**
- Acessa a tabela `usuariostokens`
- **Remove** tokens onde `validadeToken < data/hora atual`
  - Ou seja, todos os tokens cujo prazo de validade já passou
- Confirma a deletion com `commit()`

### 4. **Tratamento de Erro**
Se algo falhar, registra no console sem interromper a aplicação

## Diferença entre este arquivo e limparSessoesExpiradas.js

| Aspecto       | Tokens                     | Sessões                                  |
| ------------- | -------------------------- | ---------------------------------------- |
| **Horário**   | 03:00                      | 04:00                                    |
| **Tabela**    | `usuariostokens`           | `usuariostokenssessao`                   |
| **Critério**  | `validadeToken < agora`    | `expiraEm < agora` **OU** `revogado = 1` |
| **Propósito** | Limpar tokens JWT vencidos | Limpar sessões vencidas ou revogadas     |

## Por que duas limpezas separadas?

- **Tokens** (`usuariostokens`): Armazenam informações sobre cada JWT emitido
- **Sessões** (`usuariostokenssessao`): Armazenam estado da sessão (IP, user-agent, se foi revogado)
- Um token pode estar na lista mesmo sem sessão ativa

## Fluxo

```
03:00 da manhã
    ↓
Inicia: "Iniciando limpeza de tokens..."
    ↓
Busca tokens com validadeToken expirada
    ↓
Deleta todos encontrados
    ↓
Log: "Tokens removidos: X"
    ↓
Próxima execução amanhã às 03:00
```

**Em resumo**: Task que roda automaticamente toda madrugada (03:00) para remover tokens JWT expirados, mantendo o banco limpo e pertencente.

<br><hr><br>

<a id="limparViolacoesAcesso"></a>

### O arquivo `limparViolacoesAcesso.js` é uma **tarefa agendada que limpa registos antigos de violações de acesso** (tentativas suspeitas).

## Componentes

### 1. **Agendamento com Cron**
```javascript
cron.schedule('0 5 * * *', ...)
```
- Executa **todos os dias às 05:00 da manhã** (Brasília)
- É a **última limpeza** da madrugada

**Cronologia das 3 tasks:**
```
03:00 → Limpa tokens expirados
04:00 → Limpa sessões expiradas
05:00 → Limpa violações antigas ← Este arquivo
```

### 2. **Log com Timestamp**
```javascript
const agora = new Date().toISOString().slice(0, 19).replace('T', ' ');
console.log(`[${agora}] Iniciando limpeza das violações...`);
```

### 3. **Transação no Banco** (Diferente dos anteriores!)
```javascript
await db.transaction(async trx => {
  const resultado = await trx('violacoesacesso')
    .where('data', '<', db.raw('DATE_SUB(NOW(), INTERVAL 7 DAY)'))
    .del();

  await trx.commit();
});
```

**O que faz:**
- Acessa a tabela `violacoesacesso` (onde armazena tentativas suspeitas)
- `DATE_SUB(NOW(), INTERVAL 7 DAY)` = **Data de 7 dias atrás**
- **Remove** violações onde `data < 7 dias atrás`
  - Ou seja, registros com mais de uma semana

### 4. **Tratamento de Erro**
Se falhar, registra no console

## O que é "Violações de Acesso"?

São tentativas suspeitas registradas em `violacoesacesso`, como:
- ❌ Token revogado tentando acessar
- ❌ IP diferente usando token roubado
- ❌ User-Agent diferente (outro navegador/dispositivo)
- ❌ Excesso de requisições (rate limit)
- ❌ Tentativa de ação admin sem permissão

Você viu esses registros no `middleware.js`:
```javascript
await registrarViolacao(req, `Tentativa de uso de token...`);
```

## Comparação das 3 Tasks

| Task          | Horário   | Tabela                 | Critério            | Retenção     |
| ------------- | --------- | ---------------------- | ------------------- | ------------ |
| Tokens        | 03:00     | `usuariostokens`       | Expirados           | Até vencer   |
| Sessões       | 04:00     | `usuariostokenssessao` | Expiradas/revogadas | Até vencer   |
| **Violações** | **05:00** | **`violacoesacesso`**  | **Mais de 7 dias**  | **1 semana** |

## Fluxo

```
05:00 da manhã
    ↓
Inicia: "Iniciando limpeza das violações..."
    ↓
Calcula: data limite = hoje - 7 dias
    ↓
Busca violações mais antigas que 7 dias
    ↓
Deleta todas encontradas
    ↓
Log: "Dados removidos: X"
    ↓
Próxima execução amanhã às 05:00
```

## Por que manter histórico de 7 dias?

- **Segurança**: Permite auditoria de tentativas de ataque recentes
- **Performance**: Limpa dados muito antigos que não servem mais
- **Conformidade**: Tempo razoável para investigação de incidentes

**Em resumo**: Task que roda automaticamente toda madrugada (05:00) para remover registros de violações com mais de uma semana, mantendo um histórico auditável mas não indefinido.

<br><hr><br>

<a id="bancoDados"></a>

### O arquivo `bancoDados.js` é um **utilitário helper para gerenciar transações no banco de dados**. Implementa o padrão "Atomicidade" (tudo ou nada).

## Função Principal: `executarTransacao`

É um wrapper que **garante consistência** ao executar múltiplas operações de banco de dados.

### Parâmetros

```javascript
executarTransacao(callback, mensagemErro)
```

| Parâmetro      | Tipo     | Descrição                                                                          |
| -------------- | -------- | ---------------------------------------------------------------------------------- |
| `callback`     | Function | Função assíncrona com a lógica a executar. Recebe `trx` (transação) como parâmetro |
| `mensagemErro` | string   | (Opcional) Mensagem customizada se algo falhar                                     |

### O que Faz

```
1. Inicia transação (trx)
   ↓
2. Executa o callback dentro da transação
   ↓
3. SE sucesso → COMMIT (salva as mudanças)
   ↓
4. SE erro → ROLLBACK (desfaz tudo)
   ↓
5. SEMPRE → Limpa recursos
```

## Exemplo Prático

```javascript
// ANTES (sem transação - PERIGOSO):
const usuarioId = await db('usuarios').insert({ nome: 'João' });
const token = await db('tokens').insert({ usuarioId, token: 'abc123' });
// Se falhar aqui ↑, usuário foi criado mas token não ← INCONSISTÊNCIA!

// DEPOIS (com transação - SEGURO):
const resultado = await executarTransacao(async (trx) => {
  const [usuarioId] = await trx('usuarios').insert({ nome: 'João' });
  const [tokenId] = await trx('tokens').insert({ usuarioId, token: 'abc123' });

  return {
    status: 201,
    mensagem: "Usuário criado com token!",
    usuarioId,
    tokenId
  };
}, "Erro ao criar usuário com token");

// Se falhar em qualquer ponto:
// - usuário NÃO é criado
// - token NÃO é criado
// - Retorna erro com mensagem customizada
```

## Fluxo Detalhado

### ✅ Caso de Sucesso
```javascript
const resultado = await executarTransacao(async (trx) => {
  await trx('usuarios').insert({ nome: 'Ana' });
  return { status: 201, mensagem: "OK" };
});

// Resultado:
// {
//   status: 201,
//   mensagem: "OK"
// }
```

### ❌ Caso de Erro
```javascript
const resultado = await executarTransacao(async (trx) => {
  await trx('usuarios').insert({ nome: 'Ana' });
  throw new Error("Falha intencional");
}, "Erro ao criar usuário");

// Resultado:
// {
//   status: 500,
//   mensagem: "Erro ao criar usuário",
//   erro: true
//   // Usuário NÃO foi criado (rollback automático)
// }
```

## Bloco Finally

```javascript
finally {
  trx.isCompleted() && trx.destroy();
}
```
Garante que recursos da transação sejam liberados **mesmo em erro**, evitando memory leaks.

## Por que é Importante?

**Atomicidade** = ou tudo funciona ou nada funciona. Nunca deixa o banco em estado "meio criado".

Exemplos onde é crítico:
- 💳 Transferência bancária (débito + crédito)
- 👤 Criar usuário + registrar log
- 🔐 Criar token + registrar sessão
- 🗑️ Deletar usuário + limpar referências

**Em resumo**: Utilitário que encapsula transações do banco, garantindo que múltiplas operações succedem ou falham juntas, mantendo consistência dos dados.

<br><hr><br>

### O arquivo `cript.js` é um **utilitário de criptografia e segurança**. Implementa funções para hashing de senhas e gerenciamento de JWT.

## Funções de Geração Aleatória

### 1. `randomicoTextoBaseData()`
```javascript
(+new Date() * Math.random()).toString(36)
```
- **Gera**: Texto aleatório de ~12 caracteres
- **Base**: Timestamp atual + número aleatório
- **Uso**: IDs temporários, tokens não críticos
- **Exemplo**: `"8f3x2h5k1p"`

### 2. `randomicoUUID()`
```javascript
randomUUID().replace(/-/g, "")
```
- **Gera**: UUID único sem hífens
- **Exemplo**: `"550e8400e29b41d4a716446655440000"` (sem os `-`)
- **Uso**: JTI (JWT ID) único para cada token

## Funções de Hashing (Senhas)

### 3. `criarHash(texto)`
```javascript
bcrypt.hash(texto, 10)
```
- **O que faz**: Cria hash seguro da senha
- **Parâmetro `10`**: Nível de segurança (quanto maior, mais seguro mas lento)
- **Retorna**: Promise com hash irreversível

**Exemplo:**
```javascript
const hashSenha = await criarHash("Minha@Senha123");
// Resultado: $2b$10$XyZ1a2B3c4D5e6F7g8H9i.K1L2M3N4O5P6Q7R8S9T0U1V2W3X4Y5Z6
```

### 4. `compararHash(texto, hash)`
```javascript
bcrypt.compare(texto, hash)
```
- **O que faz**: Verifica se a senha corresponde ao hash
- **Retorna**: `true` ou `false`

**Exemplo:**
```javascript
const senhaCorreta = await compararHash("Minha@Senha123", hashSenha);
// Resultado: true

const senhaErrada = await compararHash("SenhaErrada", hashSenha);
// Resultado: false
```

## Funções de JWT (Autenticação)

### 5. `gerarToken(objeto)`
```javascript
jwt.sign(objeto, process.env.JWT_SECRET, { algorithm: 'HS256' })
```
- **O que faz**: Cria um token JWT assinado
- **Entrada**: Objeto com dados do usuário (id, email, etc)
- **Retorna**: Token JWT criptografado

**Exemplo:**
```javascript
const token = gerarToken({
  id: 1,
  email: "user@email.com",
  jti: "550e8400e29b41d4a716446655440000"
});
// Resultado: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWw..."
```

### 6. `decodificarToken(token)`
```javascript
jwt.decode(token)
```
- **O que faz**: Decodifica token **sem validar assinatura**
- **Retorna**: Dados do token ou `null`
- **⚠️ Cuidado**: Não verifica se é válido/expirado!

### 7. `verificarToken(token)` ⭐ **Mais Importante**
```javascript
jwt.verify(token, process.env.JWT_SECRET)
```
- **O que faz**: Valida token JWT
- **Verifica**:
  - ✅ Assinatura está certa
  - ✅ Token não expirou
  - ✅ Dados não foram alterados
- **Retorna**: Dados se válido, `null` se inválido

**Exemplo:**
```javascript
const tokenValido = verificarToken(token);
if (tokenValido) {
  console.log(tokenValido.id); // ID do usuário
  console.log(tokenValido.jti); // JWT ID único
} else {
  console.log("Token expirado ou inválido!");
}
```

## Fluxo de Uso Completo

### 📝 **Registro (Criar Senha)**
```javascript
1. Usuário fornece: "Minha@Senha123"
   ↓
2. criarHash("Minha@Senha123")
   ↓
3. Salva no banco: "$2b$10$HASH_DA_SENHA_AQUI"
```

### 🔐 **Login (Verificar Senha)**
```javascript
1. Usuário fornece: "Minha@Senha123"
   ↓
2. Busca hash do banco: "$2b$10$HASH_DA_SENHA_AQUI"
   ↓
3. compararHash("Minha@Senha123", hash)
   ↓
4. Se true → gerarToken({ id: 123, email: "..." })
   ↓
5. Retorna JWT para cliente
```

### 🎫 **Validar Acesso (Verificar Token)**
```javascript
1. Cliente envia header: "Authorization: Bearer TOKEN_AQUI"
   ↓
2. middlewareAutenticacao extrai o token
   ↓
3. verificarToken(token)
   ↓
4. Se válido → Permite acesso
   ↓
5. Se inválido → Bloqueia (401/403)
```

## Diferenças Importantes

| Função             | Seguro?   | Reversível?      | Uso                     |
| ------------------ | --------- | ---------------- | ----------------------- |
| `criarHash`        | ✅ Sim     | ❌ Não            | Senhas                  |
| `compararHash`     | ✅ Sim     | -                | Validar senhas          |
| `gerarToken`       | ✅ Sim     | ❌ Não (assinado) | Autenticação            |
| `decodificarToken` | ❌ **NÃO** | ✅ Sim            | Apenas leitura (danger) |
| `verificarToken`   | ✅ Sim     | -                | Validar JWT             |

⚠️ **Nunca use `decodificarToken`** para validação sensível. Use sempre `verificarToken`.

**Em resumo**: Arquivo que centraliza toda a criptografia da aplicação: hashing de senhas com bcrypt e geração/validação de tokens JWT.

<br><hr><br>

<a id="generica"></a>

### O arquivo `generica.js` contém **funções utilitárias genéricas** reutilizáveis em toda a aplicação.

## Funções

### 1. `estaVazio(valor)`
Verifica se uma variável está "vazia" em qualquer formato:

```javascript
estaVazio(undefined)        // true
estaVazio([])              // true (array vazio)
estaVazio("   ")           // true (só espaços)
estaVazio({})              // true (objeto vazio)
estaVazio(null)            // false (null não é testado)

estaVazio("texto")         // false
estaVazio([1, 2])          // false
estaVazio({ id: 1 })       // false
```

**Uso típico**: Validar se dados foram fornecidos antes de processar
```javascript
if (!estaVazio(email)) {
  // Email foi fornecido
} else {
  return erro("Email é obrigatório");
}
```

---

### 2. `dataHoraAtual()`
Retorna a data e hora **atual sem formatação** (objeto Moment.js):

```javascript
const agora = dataHoraAtual();
// Resultado: Moment {_isAMomentObject: true, ...}
```

**Uso**: Operações com datas (adicionar dias, comparações, etc)

---

### 3. `dataHoraAtualFormatada()`
Retorna a data e hora **atual formatada**:

```javascript
dataHoraAtualFormatada();
// Resultado: "2026-03-30 14:25:33"
```

**Uso**: Logs, registros no banco, exibição ao usuário

---

### 4. `converteData(data)`
Converte data do **formato brasileiro** para **americano**:

```javascript
converteData("30/03/2026")  // "2026-03-30"
converteData("01/12/2025")  // "2025-12-01"

converteData("2026-03-30")  // "2026-03-30" (já está em US, não muda)
converteData("")            // "" (vazio retorna vazio)
```

**Funcionamento:**
```
Entrada: "30/03/2026"
         ↓
Split by '/': ["30", "03", "2026"]
         ↓
Reverse: ["2026", "03", "30"]
         ↓
Join by '-': "2026-03-30"
         ↓
Saída: "2026-03-30"
```

**Uso**: Converter datas do frontend (BR) para banco de dados (US)

---

### 5. `trataErro(erro, msg)` ⭐ **Mais Importante**
Formata e registra erros de forma padronizada:

**Parâmetros:**
- `erro`: Objeto de erro (tem `.message` e `.stack`)
- `msg`: Mensagem personalizada (opcional)

**Exemplo 1 - Com mensagem customizada:**
```javascript
try {
  await db.query("SELECT * FROM usuarios");
} catch (erro) {
  trataErro(erro, "Erro ao buscar usuários");
  // Log: "Erro ao buscar usuários - Error: Connection failed"
}
```

**Exemplo 2 - Sem mensagem:**
```javascript
try {
  JSON.parse("json inválido");
} catch (erro) {
  trataErro(erro);
  // Log: "Erro: - SyntaxError: Unexpected token..."
}
```

### Fluxo Interno de `trataErro`

```javascript
1. Recebe erro e mensagem
   ↓
2. Se mensagem vazia → usa "Erro:" como padrão
   ↓
3. Monta string: "mensagem - erro.message"
   ↓
4. Registra em log (arquivo)
   ↓
5. Se DEBUG='S' → também mostra no console
   ↓
6. Retorna mensagem formatada
```

### Fluxo no console (quando DEBUG='S')

```
2026-03-30 14:25:33 : Erro ao buscar usuários - Connection failed
Erro ao buscar usuários - Connection failed
[Stack trace completo aqui...]
```

## Integração com Projeto

Você verá essas funções sendo usadas em vários arquivos:

**Em listaSchema.js:**
```javascript
if (estaVazio(msg)) {
  msg = 'JSON Inválido';
}
```

**Em middlewares:**
```javascript
const { estaVazio } = require('../utils/generica');
if (!estaVazio(token)) {
  // Token foi fornecido
}
```

**Em serviços/controllers:**
```javascript
const { trataErro } = require('./generica');
try {
  // operação
} catch (erro) {
  return trataErro(erro, "Erro ao criar usuário");
}
```

## Resumo das Funcionalidades

| Função                   | Entrada                  | Saída                        | Uso                  |
| ------------------------ | ------------------------ | ---------------------------- | -------------------- |
| `estaVazio`              | Variável (qualquer tipo) | boolean                      | Validar dados vazios |
| `dataHoraAtual`          | ❌ Nenhuma                | Moment object                | Operações com datas  |
| `dataHoraAtualFormatada` | ❌ Nenhuma                | string (YYYY-MM-DD HH:mm:ss) | Logs e exibição      |
| `converteData`           | string (DD/MM/YYYY)      | string (YYYY-MM-DD)          | Converter formato    |
| `trataErro`              | erro, msg                | string formatada             | Registrar erros      |

**Em resumo**: Arquivo com 5 funções utilitárias simples mas essenciais para validação, manipulação de datas e tratamento padronizado de erros em toda a aplicação.

<br><hr><br>

<a id="log"></a>

### O arquivo `log.js` configura um **sistema de logging (geração de logs)** usando a biblioteca Winston. Serve para registrar erros em arquivos.

## Componentes

### 1. **Winston**
```javascript
const winston = require('winston')
require('winston-daily-rotate-file')
```
- **Winston**: Biblioteca popular para logging em Node.js
- **winston-daily-rotate-file**: Plugin que rotaciona logs por data

---

### 2. **TransporteDiario** (Configuração do Arquivo)
```javascript
const transporteDiario = new winston.transports.DailyRotateFile({
  filename: 'logs/app-%DATE%.log',
  auditFile: 'logs/rotacao-audit.json',
  datePattern: 'YYYY-MM-DD',
  zippedArchive: false,
  maxFiles: '5d',
  level: 'error',
  format: winston.format.combine(...)
})
```

Cada linha faz algo específico:

| Parâmetro                              | Descrição                                                                    |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| `filename: 'logs/app-%DATE%.log'`      | Nome do arquivo. `%DATE%` é substituído pela data (ex: `app-2026-03-30.log`) |
| `auditFile: 'logs/rotacao-audit.json'` | Registra metadata sobre rotações de arquivos                                 |
| `datePattern: 'YYYY-MM-DD'`            | Formato da data nos arquivos (2026-03-30)                                    |
| `zippedArchive: false`                 | Não compacta arquivos antigos em .zip                                        |
| `maxFiles: '5d'`                       | **Mantém logs dos últimos 5 dias**. Deleta automaticamente após 5 dias       |
| `level: 'error'`                       | **Apenas registra erros** (não info, warn, debug)                            |

---

### 3. **Formato do Log**
```javascript
format: winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    return `${timestamp} [${level.toUpperCase()}] ${message}${stack ? `\n${stack}` : ''}`
  })
)
```

**Define como aparecer no arquivo:**

```
2026-03-30 14:25:33 [ERROR] Erro ao buscar usuários
Error: Connection failed
    at connect (config/conexao.js:15:20)
    at async buscarUsuarios (api/usuarios/usuariosService.js:25:40)
```

Quebra assim:
```
${timestamp}        → 2026-03-30 14:25:33
[${level}]          → [ERROR]
${message}          → Erro ao buscar usuários
${stack}            → Stack trace (se houver erro)
```

---

### 4. **Logger Principal**
```javascript
const gerarLog = winston.createLogger({
  transports: [transporteDiario]
})

module.exports = { gerarLog }
```
- Cria o logger com o transporte configurado
- Exporta para ser usado em outro arquivos

---

## Como é Usado

### No arquivo generica.js:
```javascript
const { gerarLog } = require('./log');

trataErro: (erro, msg) => {
  let erroMensagem = msg + ` - ${erro?.message || erro}`;

  gerarLog.error(erroMensagem, { stack: erro?.stack });
  // ⬆️ Registra em logs/app-2026-03-30.log
}
```

### Uso direto (exemplo):
```javascript
const { gerarLog } = require('./utils/log');

gerarLog.error("Falha ao conectar no banco", { stack: erro.stack });

// No arquivo logs/app-2026-03-30.log:
// 2026-03-30 14:25:33 [ERROR] Falha ao conectar no banco
// Error: Connection timeout
//     at TCPConnection.connect...
```

---

## Estrutura de Pastas

```
projeto/
├── server/
│   ├── logs/
│   │   ├── app-2026-03-28.log  ← Deletado automaticamente após 5 dias
│   │   ├── app-2026-03-29.log
│   │   ├── app-2026-03-30.log  ← Atual
│   │   └── rotacao-audit.json  ← Metadata das rotações
│   └── src/
│       └── utils/
│           └── log.js
```

---

## Fluxo Automático

```
DIA 1 (30/03) → Cria app-2026-03-30.log
  ↓ Registro de erro
  └─ Salva no arquivo

DIA 2 (31/03) → Cria app-2026-03-31.log
  ↓ Logs antigos continuam existindo

DIA 5 (03/04) → Cria app-2026-04-03.log

DIA 6 (04/04) → Cria app-2026-04-04.log
  │ Verifica: existem logs de 6 dias atrás?
  └─ SIM → app-2026-03-30.log é DELETADO automaticamente
```

---

## Benefícios

✅ **Auditoria**: Registra todos os erros com data/hora e stack trace
✅ **Não perde dados**: Mantém 5 dias de histórico
✅ **Não explode disco**: Deleta automaticamente após 5 dias
✅ **Rotação automática**: Novo arquivo a cada dia
✅ **Rastreamento**: Identifica quando e por quê erros aconteceram

---

## Níveis de Log (Winston)

Pode usar outros níveis além de `error`:
```javascript
gerarLog.error(msg)      // Erros críticos
gerarLog.warn(msg)       // Avisos
gerarLog.info(msg)       // Informações
gerarLog.debug(msg)      // Debug
```

---

**Em resumo**: Arquivo que configura um sistema de logging automático que gera um arquivo de log por dia, registra apenas erros, mantém histórico de 5 dias e deleta automaticamente logs mais antigos.

<br><hr><br>

<a id="mail"></a>

### O arquivo `mail.js` configura o **sistema de envio de emails** da aplicação usando Nodemailer. Gerencia SMTP e templates HTML.

## 1. **Configuração do Nodemailer**

```javascript
const emailConfig = {
  host: process.env.EMAIL_HOST,        // Servidor SMTP (ex: smtp.gmail.com)
  port: process.env.EMAIL_PORT,        // Porta (587 ou 465)
  secure: process.env.EMAIL_SECURE === "true",  // TLS/SSL
  auth: {
    user: process.env.EMAIL_USER,      // Email remetente
    pass: process.env.EMAIL_PASS,      // Senha/token
  },
  tls: {
    rejectUnauthorized: false,         // Permite certificados auto-assinados
  },
};

const transporter = nodemailer.createTransport(emailConfig);
```
- Cria a conexão SMTP com base em variáveis de ambiente
- `transporter` é o objeto que envia os emails

---

## 2. **Função `sendEmail()` - Envia o Email**

```javascript
sendEmail: async (subject, body, recipient) => {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: recipient,
    subject: subject,
    text: "",
    html: body,
  });
}
```

**Parâmetros:**
- `subject`: Assunto do email (ex: "Confirme seu cadastro")
- `body`: Conteúdo HTML (vem dos templates abaixo)
- `recipient`: Email do destinatário

**Exemplo de uso:**
```javascript
const { sendEmail, emailCadastro } = require('./utils/mail');

const link = "https://app.com/ativar/abc123xyz";
const html = emailCadastro(link);

await sendEmail("Ative sua conta!", html, "usuario@email.com");
```

---

## 3. **Templates de Email**

### A. `emailCadastro(link)` - Ativar Conta
```
┌─────────────────────────────┐
│        Logo da App          │
├─────────────────────────────┤
│ Bem Vindo ao [APP_NOME]!    │
│                             │
│ Para ativar sua conta, clic │
│ no botão abaixo...          │
│                             │
│   [   ATIVAR CONTA   ]      │
│                             │
│ Botão não funciona?         │
│ Cole este URL:              │
│ https://app.com/ativar/...  │
└─────────────────────────────┘
```

**Usado quando**: Novo usuário faz cadastro

---

### B. `emailBoasVindas(nome, link)` - Bem-vindo
```
┌─────────────────────────────┐
│        Logo da App          │
├─────────────────────────────┤
│ Olá João!                   │
│ Bem Vindo ao [APP_NOME]!    │
│                             │
│ Sua conta já está ativada.  │
│                             │
│   [     ENTRAR      ]       │
│                             │
│ Botão não funciona?         │
│ Cole este URL:              │
│ https://app.com/login       │
└─────────────────────────────┘
```

**Usado quando**: Conta foi ativada com sucesso

---

### C. `emailRecuperarSenha(nome, link)` - Reset de Senha
```
┌─────────────────────────────┐
│        Logo da App          │
├─────────────────────────────┤
│ Olá João!                   │
│                             │
│ Você solicitou redefinir    │
│ sua senha. Clique abaixo:   │
│                             │
│   [   RESETAR SENHA   ]     │
│                             │
│ ⚠️ Link expira em 60 min    │
│                             │
│ Se não solicitou, ignore.   │
└─────────────────────────────┘
```

**Usado quando**: Usuário clica em "Esqueci minha senha"

---

### D. `emailSenhaAlterada(nome)` - Confirmação
```
┌─────────────────────────────┐
│        Logo da App          │
├─────────────────────────────┤
│ Olá João!                   │
│                             │
│ Sua senha foi alterada.     │
│                             │
│ Se não foi você, contate:   │
│ [equipe de suporte]         │
│                             │
│ Sua segurança é importante! │
└─────────────────────────────┘
```

**Usado quando**: Senha foi alterada com sucesso

---

## Fluxo de E-mails Completo

```
1. CADASTRO
   └─→ Novo usuário cria conta
       └─→ sendEmail(..., emailCadastro(linkAtivacao), email)
           └─→ Usuário recebe "Bem Vindo" com link de ativação

2. ATIVAÇÃO
   └─→ Usuário clica no link
       └─→ Conta ativada
           └─→ sendEmail(..., emailBoasVindas(nome, linkLogin), email)
               └─→ Usuário recebe "Bem-vindo" com link para entrar

3. ESQUECI SENHA
   └─→ Usuário clica "Esqueci minha senha"
       └─→ sendEmail(..., emailRecuperarSenha(nome, linkReset), email)
           └─→ Usuário recebe link para resetar (60 min válido)

4. RESET CONCLUÍDO
   └─→ Nova senha foi definida
       └─→ sendEmail(..., emailSenhaAlterada(nome), email)
           └─→ Usuário recebe confirmação de mudança
```

---

## Variáveis de Ambiente Necessárias

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=seu-email@gmail.com
EMAIL_PASS=sua-senha-ou-token
EMAIL_FROM=nao-responda@appname.com
APP_NOME=Meu App de Login
```

---

## Estilo dos Emails

Todos os templates usam:
- ✅ HTML puro (compatível com todos os clientes de email)
- ✅ Estilos inline (não depende de CSS externo)
- ✅ Logo no topo
- ✅ Botão CTA (Call To Action) em azul
- ✅ URL alternativa se botão não funcionar
- ✅ Responsive (funciona em mobile)
- ✅ Assinatura com nome da app

---

**Em resumo**: Arquivo que configura envio de emails via SMTP e fornece 4 templates HTML pré-formatados para os principais fluxos de autenticação (cadastro, ativação, recuperação de senha, confirmação de mudança).

<br><hr><br>

<a id="retornoHttp"></a>

### O arquivo `retornoHttp.js` **padroniza todas as respostas HTTP da API** em um formato consistente. Garante que a resposta seja sempre um JSON estruturado.

## Estrutura Padrão de Resposta

Todas as respostas seguem este formato:

```json
{
  "sucesso": true/false,
  "mensagem": "Descrição da resposta",
  "dados": { /* opcional */ }
}
```

---

## Função Interna: `trataMensagem(msg, sucesso, dados)`

Monta a resposta padronizada:

```javascript
trataMensagem("Usuário criado!", true, { usuarioId: 123 });

// Resultado:
{
  "sucesso": true,
  "mensagem": "Usuário criado!",
  "dados": { "usuarioId": 123 }
}
```

**Limpeza automática**: Remove `mensagem` e `status` dos dados se existirem (evita redundância).

---

## Funções de Erro

### 1. `resErroValidacao()` - 422
Dados não passaram em **validações de negócio**:
```javascript
resErroValidacao(res, "Email já cadastrado", 422);

// Resposta:
{
  "sucesso": false,
  "mensagem": "Email já cadastrado"
}
```

**Uso típico**: Email duplicado, CPF inválido, senha fraca

---

### 2. `resErroClient()` - 400
**Erro do cliente** (requisição malformada):
```javascript
resErroClient(res, "Campo obrigatório faltando", 400);

// Resposta:
{
  "sucesso": false,
  "mensagem": "Campo obrigatório faltando"
}
```

**Usado no middleware**: Token não fornecido, JSON inválido

---

### 3. `resErroPermissao()` - 403
Usuário **não tem permissão**:
```javascript
resErroPermissao(res, "Acesso negado. Você não é admin.", 403);

// Resposta:
{
  "sucesso": false,
  "mensagem": "Acesso negado. Você não é admin."
}
```

**Uso típico**: Tentativa de ação admin sem ser admin, token revogado

---

### 4. `resNaoEncontrado()` - 404
**Recurso não existe**:
```javascript
resNaoEncontrado(res, "Usuário não encontrado");

// Resposta:
{
  "sucesso": false,
  "mensagem": "Usuário não encontrado"
}
```

**Uso típico**: GET `/usuarios/999` onde ID 999 não existe

---

### 5. `resErroServer()` - 500
**Erro interno do servidor**:
```javascript
resErroServer(res, "Falha ao conectar no banco de dados", 500);

// Resposta:
{
  "sucesso": false,
  "mensagem": "Falha ao conectar no banco de dados"
}
```

**Uso típico**: Exceção não tratada, problema no banco

---

## Função de Sucesso

### `resSucesso()` - 200
**Operação realizada com sucesso**:
```javascript
resSucesso(res, "Usuário criado com sucesso!", 201, {
  usuarioId: 123,
  email: "usuario@email.com"
});

// Resposta:
{
  "sucesso": true,
  "mensagem": "Usuário criado com sucesso!",
  "dados": {
    "usuarioId": 123,
    "email": "usuario@email.com"
  }
}
```

---

## Tabela de Códigos HTTP

| Função             | Código  | Significado                             |
| ------------------ | ------- | --------------------------------------- |
| `resErroClient`    | **400** | Bad Request (erro do cliente)           |
| `resErroValidacao` | **422** | Unprocessable Entity (validação falhou) |
| `resErroPermissao` | **403** | Forbidden (sem permissão)               |
| `resNaoEncontrado` | **404** | Not Found (recurso não existe)          |
| `resErroServer`    | **500** | Internal Server Error                   |
| `resSucesso`       | **200** | OK (sucesso)                            |

---

## Exemplos Reais de Uso

### Cadastro de Usuário
```javascript
// arquivo: api/usuarios/usuariosController.js

const { resSucesso, resErroValidacao } = require('../../utils/retornoHttp');

cadastrarUsuario: async (req, res) => {
  try {
    const { email, senha } = req.body;

    // Validação
    if (!email || !senha) {
      return resErroValidacao(res, "Email e senha são obrigatórios");
    }

    // Verifica se email já existe
    const usuarioExistente = await db('usuarios').where({ email });
    if (usuarioExistente.length > 0) {
      return resErroValidacao(res, "Email já cadastrado");
    }

    // Cria usuário
    const [usuarioId] = await db('usuarios').insert({ email, senha });

    return resSucesso(res, "Usuário criado com sucesso!", 201, {
      usuarioId,
      email
    });
  } catch (erro) {
    return resErroServer(res, "Erro ao criar usuário");
  }
}
```

**Respostas possíveis:**

❌ Sem email/senha:
```json
{ "sucesso": false, "mensagem": "Email e senha são obrigatórios" }
```

❌ Email duplicado:
```json
{ "sucesso": false, "mensagem": "Email já cadastrado" }
```

✅ Sucesso:
```json
{
  "sucesso": true,
  "mensagem": "Usuário criado com sucesso!",
  "dados": { "usuarioId": 1, "email": "novo@email.com" }
}
```

---

## Vantagens

✅ **Consistência**: Toda resposta segue o mesmo padrão
✅ **Previsibilidade**: Frontend sempre sabe o formato
✅ **Facilita debug**: Sempre tem `sucesso` e `mensagem`
✅ **Flexibilidade**: Aceita dados customizados
✅ **Códigos HTTP corretos**: Cada erro tem seu código apropriado

---

**Em resumo**: Arquivo que fornece 6 funções para padronizar respostas HTTP (5 para erros, 1 para sucesso), garantindo que toda API retorne JSON estruturado com `sucesso`, `mensagem` e `dados` opcionais.

<br><hr><br>

<a id=""></a>

###
