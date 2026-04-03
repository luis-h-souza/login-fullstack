(function () {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  const email = params.get('email');

  // Validar que o link tem os dados necessários
  if (!token || !email) {
    const form = document.getElementById('novaSenhaForm');
    form.innerHTML = '<div class="form-message error">Link inválido ou expirado. <a href="./recuperar-senha.html">Solicite um novo link.</a></div>';
    return;
  }

  const form = document.getElementById('novaSenhaForm');
  const btn = document.getElementById('submitBtn');
  const inputSenha = document.getElementById('senha');
  const inputConfirmar = document.getElementById('confirmar');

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
      setTimeout(() => { if (div.parentNode) div.remove(); }, 6000);
    }
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (inputSenha.value !== inputConfirmar.value) {
      showFormMessage('As senhas não coincidem.', 'error');
      return;
    }

    const textoOriginal = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Redefinindo...';

    try {
      const { ok, data } = await Api.redefinirSenha(token, email, inputSenha.value);

      if (ok) {
        form.reset();
        updateButton();
        showFormMessage(
          'Senha redefinida com sucesso! Você já pode fazer login.',
          'success'
        );
        setTimeout(() => { window.location.href = './index.html'; }, 3000);
        return;
      }

      showFormMessage(data?.mensagem || 'Erro ao redefinir senha. O link pode ter expirado.', 'error');
    } catch (_) {
      showFormMessage('Erro ao conectar com o servidor. Verifique sua conexão.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = textoOriginal;
    }
  });
})();
