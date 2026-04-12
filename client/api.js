(function () {
  // Detectar ambiente: se não for localhost, usar URL de produção
  const BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000'
    : 'https://seu-backend-url.com'; // ALTERA AQUI PARA URL DO BACKEND EM PRODUÇÃO

  async function requisicao(endpoint, { method = 'GET', body, autenticado = false } = {}) {
    const headers = { 'Content-Type': 'application/json' };

    if (autenticado) {
      const token = localStorage.getItem('token');
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }

    const config = { method, headers };
    if (body !== undefined) config.body = JSON.stringify(body);

    const res = await fetch(`${BASE_URL}${endpoint}`, config);

    let data = null;
    try {
      data = await res.json();
    } catch (_) { /* sem corpo JSON */ }

    return { ok: res.ok, status: res.status, data };
  }

  window.Api = {
    login: (email, senha) =>
      requisicao('/usuarios/login', { method: 'POST', body: { email, senha } }),

    cadastrar: (dados) =>
      requisicao('/usuarios', { method: 'POST', body: dados }),

    buscarUsuario: (id) =>
      requisicao(`/usuarios/${id}`, { autenticado: true }),

    atualizarUsuario: (id, dados) =>
      requisicao(`/usuarios/${id}`, { method: 'PUT', body: dados, autenticado: true }),

    logout: () =>
      requisicao('/usuarios/logout', { method: 'POST', autenticado: true }),

    ativarConta: (token, email) =>
      requisicao('/usuarios/ativar', { method: 'POST', body: { token, email } }),

    novoTokenAtivacao: (email) =>
      requisicao('/usuarios/novo-token', { method: 'POST', body: { email } }),

    solicitarRedefinicaoSenha: (email) =>
      requisicao('/usuarios/solicitar-senha', { method: 'POST', body: { email } }),

    redefinirSenha: (token, email, senha) =>
      requisicao('/usuarios/nova-senha', { method: 'POST', body: { token, email, senha } }),

    listarUsuarios: () =>
      requisicao('/usuarios', { autenticado: true }),

    desativarUsuario: (id) =>
      requisicao(`/usuarios/${id}/desativar`, { method: 'PATCH', autenticado: true }),

    reativarUsuario: (id) =>
      requisicao(`/usuarios/${id}/reativar`, { method: 'PATCH', autenticado: true }),

    deletarUsuario: (id) =>
      requisicao(`/usuarios/${id}`, { method: 'DELETE', autenticado: true }),
  };
})();
