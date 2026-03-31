const express = require('express')
const dotenv = require('dotenv')
const app = express()

// Carrega variávies de ambiente
dotenv.config()

// Configurações globais middlewares
const { configurarMiddleware } = require('./config/middlewares');
configurarMiddleware(app);

// Rotas da API
require('./api/usuarios/usuariosRoutes')(app);

// Conexão com banco de dados
const db = require('./config/conexao')
db.raw('SELECT 1') // Executa uma consulta simples para validar a conexão
  .then(() => console.log("✅ Banco de dados conectado com sucesso!"))
  .catch((erro) => console.error("❌ Erro na conexão com o banco:", erro));

// Agenda a tarefa de limpeza de tokens
require('./tasks/limparTokensExpirados');

// Agenda a tarefa de limpeza de sessoes
require('./tasks/limparSessoesExpiradas');

// Agenda a tarefa de limpeza das violacoes
require('./tasks/limparViolacoesAcesso');

module.exports = app
