// ================================
// INICIALIZAÇÃO
// ================================

document.addEventListener('DOMContentLoaded', () => {
  if (!verificarAutenticacao()) return;
  configurarEventos();
  atualizarDataHora();
  setInterval(atualizarDataHora, 1000);
  carregarDadosUsuario();
});

// ================================
// AUTENTICAÇÃO
// ================================

function parseJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(
      atob(base64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
    ));
  } catch (_) {
    return null;
  }
}

function verificarAutenticacao() {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = './index.html';
    return false;
  }

  const decoded = parseJwt(token);
  if (!decoded?.exp) {
    localStorage.removeItem('token');
    window.location.href = './index.html';
    return false;
  }

  if (decoded.exp < Math.floor(Date.now() / 1000)) {
    localStorage.removeItem('token');
    window.location.href = './index.html';
    return false;
  }

  return true;
}

// Verificação periódica de expiração do token
setInterval(() => {
  const token = localStorage.getItem('token');
  if (!token) return;

  const decoded = parseJwt(token);
  if (!decoded?.exp) return;

  const restante = decoded.exp - Math.floor(Date.now() / 1000);
  if (restante < 60) {
    mostrarMensagem('Sua sessão está expirando. Você será desconectado em breve.', 'warning');
    setTimeout(logout, 5000);
  }
}, 60000);

// ================================
// CARREGAR DADOS DO USUÁRIO
// ================================

async function carregarDadosUsuario() {
  const token = localStorage.getItem('token');
  const decoded = parseJwt(token);

  // Preencher sidebar com email enquanto carrega
  document.getElementById('userEmail').textContent = decoded.email;

  try {
    const { ok, data } = await Api.buscarUsuario(decoded.id);

    if (!ok) {
      if (data?.mensagem) mostrarMensagem(data.mensagem, 'error');
      return;
    }

    const usuario = data.dados.usuario;
    const nomeCompleto = `${usuario.nome} ${usuario.sobreNome}`;

    // Sidebar
    document.getElementById('userName').textContent = nomeCompleto;
    document.getElementById('userEmail').textContent = usuario.email;
    document.getElementById('firstName').textContent = usuario.nome;

    // Seção Home — informações da conta
    document.getElementById('fullName').textContent = nomeCompleto;
    document.getElementById('email').textContent = usuario.email;
    document.getElementById('accountType').textContent = usuario.usuarioAdmin ? 'Administrador' : 'Usuário Padrão';
    document.getElementById('accountStatus').textContent = usuario.ativo ? 'Ativa' : 'Inativa';
    document.getElementById('theme').textContent = {
      system: 'Sistema', light: 'Claro', dark: 'Escuro'
    }[usuario.tema] || usuario.tema;

    if (usuario.dataCadastro) {
      document.getElementById('signupDate').textContent =
        new Date(usuario.dataCadastro).toLocaleDateString('pt-BR');
    }

    // Seção Perfil — campos de edição
    document.getElementById('editNome').value = usuario.nome;
    document.getElementById('editSobreNome').value = usuario.sobreNome;
    document.getElementById('editEmail').value = usuario.email;

    // Card de total de usuários — visível apenas para admin
    if (usuario.usuarioAdmin) {
      carregarTotalUsuarios();
    }

  } catch (_) {
    mostrarMensagem('Erro ao carregar dados do usuário.', 'error');
  }
}

async function carregarTotalUsuarios() {
  document.getElementById('adminCard').style.display = 'block';

  try {
    const { ok, data } = await Api.listarUsuarios();
    if (ok) {
      const total = data.dados.usuarios?.length ?? 0;
      document.getElementById('totalUsuarios').textContent = total;
    }
  } catch (_) {
    document.getElementById('totalUsuarios').textContent = '--';
  }
}

// ================================
// CONFIGURAR EVENTOS
// ================================

function configurarEventos() {
  document.getElementById('logoutBtn').addEventListener('click', logout);

  // Navegação da sidebar — apenas links com data-section (sem href externo)
  document.querySelectorAll('.sidebar-menu a[data-section]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('.sidebar-menu a').forEach(a => a.classList.remove('active'));
      link.classList.add('active');
      mostrarSecao(link.dataset.section);

      if (window.innerWidth <= 768) {
        document.querySelector('.sidebar').classList.remove('active');
      }
    });
  });

  // Formulário de edição de perfil
  document.getElementById('perfilForm').addEventListener('submit', salvarPerfil);

  // Formulário de alteração de senha
  document.getElementById('senhaForm').addEventListener('submit', alterarSenha);
}

// ================================
// GERENCIAR SEÇÕES
// ================================

function mostrarSecao(secao) {
  document.querySelectorAll('main > section').forEach(s => s.style.display = 'none');
  const el = document.getElementById(`${secao}-section`);
  if (el) el.style.display = 'block';
}

// ================================
// SALVAR PERFIL
// ================================

async function salvarPerfil(e) {
  e.preventDefault();
  const btn = document.getElementById('salvarPerfilBtn');
  const token = localStorage.getItem('token');
  const decoded = parseJwt(token);

  const textoOriginal = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Salvando...';

  const dados = {
    operacao: 'editar',
    nome: document.getElementById('editNome').value.trim(),
    sobreNome: document.getElementById('editSobreNome').value.trim(),
  };

  try {
    const { ok, data } = await Api.atualizarUsuario(decoded.id, dados);

    if (ok) {
      mostrarMensagemSecao('profile', data?.mensagem || 'Perfil atualizado com sucesso!', 'success');
      await carregarDadosUsuario();
    } else {
      mostrarMensagemSecao('profile', data?.mensagem || 'Erro ao salvar perfil.', 'error');
    }
  } catch (_) {
    mostrarMensagemSecao('profile', 'Erro ao conectar com o servidor.', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = textoOriginal;
  }
}

// ================================
// ALTERAR SENHA
// ================================

async function alterarSenha(e) {
  e.preventDefault();
  const btn = document.getElementById('alterarSenhaBtn');
  const token = localStorage.getItem('token');
  const decoded = parseJwt(token);

  const senhaAtual = document.getElementById('senhaAtual').value;
  const novaSenha = document.getElementById('novaSenha').value;
  const confirmarSenha = document.getElementById('confirmarSenha').value;

  if (novaSenha !== confirmarSenha) {
    mostrarMensagemSecao('settings', 'As senhas não coincidem.', 'error');
    return;
  }

  const textoOriginal = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Alterando...';

  const dados = {
    operacao: 'editarSenha',
    senhaAtual,
    senha: novaSenha,
  };

  try {
    const { ok, data } = await Api.atualizarUsuario(decoded.id, dados);

    if (ok) {
      document.getElementById('senhaForm').reset();
      mostrarMensagemSecao('settings', 'Senha alterada com sucesso!', 'success');
    } else {
      mostrarMensagemSecao('settings', data?.mensagem || 'Erro ao alterar senha.', 'error');
    }
  } catch (_) {
    mostrarMensagemSecao('settings', 'Erro ao conectar com o servidor.', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = textoOriginal;
  }
}

// ================================
// LOGOUT
// ================================

async function logout() {
  if (!confirm('Tem certeza que deseja sair?')) return;

  try {
    await Api.logout();
  } catch (_) { /* continuar mesmo com erro */ }

  localStorage.removeItem('token');
  window.location.href = './index.html';
}

// ================================
// UTILITÁRIOS
// ================================

function atualizarDataHora() {
  const el = document.getElementById('dateTime');
  if (!el) return;
  el.textContent = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function mostrarMensagem(mensagem, tipo = 'info') {
  const mainContent = document.querySelector('.main-content');
  const anterior = mainContent.querySelector('.toast-message');
  if (anterior) anterior.remove();

  const div = document.createElement('div');
  div.className = `form-message ${tipo} toast-message`;
  div.textContent = mensagem;
  div.style.marginBottom = '1rem';
  mainContent.insertBefore(div, mainContent.firstChild);

  setTimeout(() => { if (div.parentNode) div.remove(); }, 5000);
}

function mostrarMensagemSecao(secao, mensagem, tipo = 'info') {
  const section = document.getElementById(`${secao}-section`);
  const anterior = section.querySelector('.form-message');
  if (anterior) anterior.remove();

  const div = document.createElement('div');
  div.className = `form-message ${tipo}`;
  div.textContent = mensagem;
  div.style.marginBottom = '1rem';
  section.insertBefore(div, section.firstChild);

  if (tipo !== 'success') {
    setTimeout(() => { if (div.parentNode) div.remove(); }, 5000);
  }
}
