const express = require('express')
const dotenv = require('dotenv')
const app = express()

dotenv.config()

const { configurarMiddleware } = require('./config/middlewares');
configurarMiddleware(app);

require('./api/usuarios/usuariosRoutes')(app);

const db = require('./config/conexao')
db.raw('SELECT 1')
  .then(() => console.log("✅ Banco de dados conectado com sucesso!"))
  .catch((erro) => console.error("❌ Erro na conexão com o banco:", erro));

require('./tasks/limparTokensExpirados');
require('./tasks/limparSessoesExpiradas');
require('./tasks/limparViolacoesAcesso');

module.exports = app
