(function () {
  const form = document.getElementById('recuperarForm');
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
      setTimeout(() => { if (div.parentNode) div.remove(); }, 6000);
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
    btn.textContent = 'Enviando...';

    try {
      const { ok, data } = await Api.solicitarRedefinicaoSenha(form.email.value.trim());

      if (ok) {
        form.reset();
        updateButton();
        showFormMessage(
          data?.mensagem || 'E-mail de recuperação enviado! Verifique sua caixa de entrada.',
          'success'
        );
        return;
      }

      showFormMessage(data?.mensagem || 'Erro ao enviar e-mail. Tente novamente.', 'error');
    } catch (_) {
      showFormMessage('Erro ao conectar com o servidor. Verifique sua conexão.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = textoOriginal;
    }
  });
})();
