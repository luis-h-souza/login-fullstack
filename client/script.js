(function () {
  const form = document.getElementById('loginForm');
  const btn = document.getElementById('submitBtn');

  function updateButton() {
    btn.disabled = !form.checkValidity();
  }

  // estado inicial
  updateButton();

  form.addEventListener('input', updateButton);
  form.addEventListener('change', updateButton);

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const submitBtnText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Entrando...';

    const data = {
      email: form.email.value.trim(),
      password: form.password.value
    };

    function showFormMessage(text, type = 'info') {
      const actions = form.querySelector('.my-form__actions');
      actions.textContent = '';
      const div = document.createElement('div');
      div.className = 'form-message ' + type;
      div.textContent = text;
      actions.appendChild(div);
      setTimeout(() => {
        if (actions.contains(div)) actions.removeChild(div);
      }, 5000);
    }

    try {
      // Fazer login
      const res = await fetch('http://localhost:3000/api/usuarios/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (res.ok) {
        const resposta = await res.json();

        // Salvar token no localStorage
        if (resposta.dados && resposta.dados.token) {
          localStorage.setItem('token', resposta.dados.token);
          console.log('✓ Login realizado com sucesso!');

          // Redirecionar para dashboard
          setTimeout(() => {
            window.location.href = './dashboard.html';
          }, 500);
        } else {
          showFormMessage('Erro: Token não recebido', 'error');
        }
        return;
      }

      // Login falhou
      let errMsg = 'Erro ao fazer login. Tente novamente.';
      try {
        const err = await res.json();
        if (err && err.mensagem) {
          errMsg = err.mensagem;
        } else if (err && err.message) {
          errMsg = err.message;
        }
      } catch (err) {
        // sem corpo JSON
      }

      showFormMessage(errMsg, 'error');
    } catch (err) {
      // Falha de rede / backend não disponível
      console.error('Erro ao conectar:', err);
      showFormMessage('Erro ao conectar com o servidor. Verifique sua conexão.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = submitBtnText;
    }
  });

  // Se já está logado, redirecionar para dashboard
  if (localStorage.getItem('token')) {
    window.location.href = './dashboard.html';
  }
})();

