const { default: rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const Redis = require('ioredis');
const { registrarViolacao } = require('../api/usuarios/usuariosController');

const redisClient = new Redis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  retryStrategy: (times) => Math.min(times * 50, 2000)
});

const limitarRequisicoesPublico = rateLimit({
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args)
  }),
  windowMs: 10 * 60 * 1000, // Janela de 10 minutos
  max: 20,                  // Máximo de 10 requisições nessa janela
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: ipKeyGenerator,
  handler: async (req, res, next, optoins) => {
    const ip = req.ip;
    const key = `ratelimit:violacoes:${ip}`;

    await redisClient.incr(key); // incrementa as tentativas
    await redisClient.expire(key, 60 * 60); // 1h de banimento

    await registrarViolacao(req, "Excedeu limite de requisições");
    return res.status(429).json({
      mensagem: "Limite atingido. Aguarde 10 minutos para tentar novamente."
    });
  }
});

const verificarPenalidade = async (req, res, next) => {
  const ip = req.ip;
  const key = `ratelimit:violacoes:${ip}`;
  const violacoes = parseInt(await redisClient.get(key)) || 0;

  if (violacoes >= 3) {
    await registrarViolacao(req, "Excedeu limite de tentativas");
    return res.status(429).json({
      mensagem: "Você excedeu o número de tentativas. Tente novamente em 1 hora."
    });
  }

  next();
};

const protegerRotaPublica = [verificarPenalidade, limitarRequisicoesPublico];

module.exports = {
  limitarRequisicoesPublico,
  verificarPenalidade,
  protegerRotaPublica
};
