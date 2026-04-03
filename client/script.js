(function () {
  // Se já está logado, redirecionar para dashboard
  if (localStorage.getItem('token')) {
    window.location.href = './dashboard.html';
    return;
  }

  const form = document.getElementById('loginForm');
  const btn = document.getElementById('submitBtn');

  function updateButton() {
    btn.disabled = !form.checkValidity();
  }

  updateButton();
  form.addEventListener('input', updateButton);
  form.addEventListener('change', updateButton);

  function showFormMessage(text, type = 'info') {
    const actions = form.querySelector('.my-form__actions');
    const anterior = actions.querySelector('.form-message');
    if (anterior) anterior.remove();

    const div = document.createElement('div');
    div.className = 'form-message ' + type;
    div.textContent = text;
    actions.insertBefore(div, actions.firstChild);

    if (type !== 'success') {
      setTimeout(() => { if (div.parentNode) div.remove(); }, 5000);
    }
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const textoOriginal = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Entrando...';

    try {
      const { ok, data } = await Api.login(
        form.email.value.trim(),
        form.senha.value
      );

      if (ok && data?.dados?.token) {
        localStorage.setItem('token', data.dados.token);
        window.location.href = './dashboard.html';
        return;
      }

      showFormMessage(data?.mensagem || 'Erro ao fazer login. Tente novamente.', 'error');
    } catch (_) {
      showFormMessage('Erro ao conectar com o servidor. Verifique sua conexão.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = textoOriginal;
    }
  });
})();
