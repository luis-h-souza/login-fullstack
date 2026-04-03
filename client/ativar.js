(async function () {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  const email = params.get('email');
  const statusMsg = document.getElementById('statusMsg');
  const acoes = document.getElementById('acoes');

  function mostrar(texto, tipo) {
    const div = document.createElement('div');
    div.className = `form-message ${tipo}`;
    div.textContent = texto;
    statusMsg.appendChild(div);
    acoes.style.display = 'block';
  }

  if (!token || !email) {
    mostrar('Link de ativação inválido.', 'error');
    return;
  }

  try {
    const { ok, data } = await Api.ativarConta(token, email);

    if (ok) {
      mostrar('Conta ativada com sucesso! Agora você pode fazer login.', 'success');
    } else {
      mostrar(data?.mensagem || 'Erro ao ativar conta. O link pode ter expirado.', 'error');
    }
  } catch (_) {
    mostrar('Erro ao conectar com o servidor. Tente novamente mais tarde.', 'error');
  }
})();
