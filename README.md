# 🛡️ Login & Authentication System

Um sistema de autenticação completo e robusto, construído para fins de estudo, cobrindo desde o gerenciamento de usuários até segurança avançada com rate-limiting e cache.

O projeto é dividido em uma arquitetura **Client-Server** desacoplada, utilizando tecnologias modernas no backend e uma abordagem "no-framework" no frontend.

---

## 🚀 Tecnologias Utilizadas

### **Frontend (Client)**
- **Vanilla JavaScript (ES2020+):** Sem frameworks (React/Vue), utilizando Fetch API e manipulação nativa do DOM.
- **HTML5 & CSS3:** Design responsivo com variáveis CSS e interface moderna.
- **JWT (JSON Web Tokens):** Gerenciamento de sessões no lado do cliente via `localStorage`.

### **Backend (Server)**
- **Node.js & Express:** Framework web para construção da API REST.
- **MySQL:** Banco de dados relacional para persistência de dados.
- **Knex.js:** Query builder para migrações e consultas SQL seguras.
- **Redis:** Utilizado para **Rate Limiting** e gerenciamento de sessões temporárias.
- **Segurança:** 
  - Hash de senhas com `bcryptjs`.
  - Proteção contra força bruta com `express-rate-limit` e Redis.
  - Validação de esquemas com `AJV`.
- **E-mail:** Integração com `Nodemailer` para ativação de conta e recuperação de senha.

---

## 🛠️ Requisitos de Instalação

### 1. Banco de Dados (MySQL)
Certifique-se de ter um servidor MySQL rodando. Importe o schema ou execute as migrações (se disponíveis).

### 2. Backend
```bash
cd server
npm install
# Configure o arquivo .env baseado no .env.example
npm run dev
```

### 3. Frontend
O frontend pode ser servido por qualquer servidor estático. Recomendamos o **VS Code Live Server**.
- Abra a pasta `client/` e inicie o Live Server na porta **5500**.

---

## 📖 Funcionalidades Principais

- **Fluxo de Cadastro:** Registro com validação de senha forte e envio de e-mail para ativação.
- **Autenticação Segura:** Login com JWT e proteção contra múltiplas tentativas falhas.
- **Dashboard de Usuário:**
  - Visualização de informações de conta.
  - Edição de perfil (nome/sobrenome).
  - Alteração de senha interna.
- **Gerenciamento Administrativo:**
  - Listagem completa de usuários.
  - Pesquisa dinâmica por ID ou E-mail.
  - Ações administrativas: Desativar, Reativar e Deletar usuários.
- **Recuperação de Senha:** Fluxo completo via token por e-mail (Forgot Password).

---

## 📂 Estrutura do Projeto

```text
├── client/              # Frontend (HTML, CSS, Vanilla JS)
│   ├── api.js           # Camada de comunicação com a API
│   ├── dashboard.js     # Lógica da área logada
│   └── ...              # Outros scripts e estilos
├── server/              # Backend (Node.js/Express)
│   ├── src/
│   │   ├── api/         # Rotas e Controladores
│   │   ├── config/      # Configurações de Middlewares e DB
│   │   ├── tasks/       # Tarefas agendadas (Limpeza de tokens)
│   │   └── utils/       # Funções utilitárias
│   └── ...
└── README.md            # Documentação Geral
```

---

## 🛡️ Camada de Segurança

Este projeto foca fortemente em segurança:
1. **Rate Limiting:** Proteção baseada em IP e usuário usando Redis.
2. **CORS:** Configurado para restringir acessos não autorizados.
3. **Senhas Hashed:** Nunca armazenamos senhas em texto puro.
4. **Validação:** Todas as entradas da API passam por validadores rigorosos.

---

## 🤝 Contribuição

Sinta-se à vontade para abrir Issues ou enviar Pull Requests para melhorias no sistema de autenticação ou design.

---

Produzido por [Luis](https://github.com/luis-h-souza) 🚀
