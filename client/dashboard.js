// ================================
// VERIFICAÇÃO DE AUTENTICAÇÃO
// ================================

// Verificar se usuário está autenticado ao carregar a página
document.addEventListener('DOMContentLoaded', () => {
  verificarAutenticacao();
  carregarDadosUsuario();
  configurarEventos();
  atualizarDataHora();
  setInterval(atualizarDataHora, 1000);
});

function verificarAutenticacao() {
  const token = localStorage.getItem('token');

  if (!token) {
    console.warn('Sem token de autenticação. Redirecionando para login...');
    window.location.href = './index.html';
    return;
  }

  // Decodificar e verificar se o token não está expirado
  try {
    const decoded = parseJwt(token);

    if (!decoded || !decoded.exp) {
      console.error('Token inválido');
      localStorage.removeItem('token');
      window.location.href = './index.html';
      return;
    }

    // Verificar se token já expirou
    const agora = Math.floor(Date.now() / 1000);
    if (decoded.exp < agora) {
      console.error('Token expirado');
      localStorage.removeItem('token');
      window.location.href = './index.html';
      return;
    }

    console.log('✓ Usuário autenticado:', decoded);
  } catch (erro) {
    console.error('Erro ao decodificar token:', erro);
    localStorage.removeItem('token');
    window.location.href = './index.html';
  }
}

// Função para decodificar JWT (sem validar assinatura)
function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(char => {
      return '%' + ('00' + char.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (erro) {
    console.error('Erro ao fazer parse do JWT:', erro);
    return null;
  }
}

// ================================
// CARREGAR DADOS DO USUÁRIO
// ================================

async function carregarDadosUsuario() {
  const token = localStorage.getItem('token');

  if (!token) {
    window.location.href = './index.html';
    return;
  }

  try {
    const decoded = parseJwt(token);

    if (!decoded) {
      throw new Error('Token inválido');
    }

    // Atualizar UI com dados do token
    const nome = decoded.nome || 'Usuário';
    const email = decoded.email || 'email@example.com';
    const nomeCompleto = decoded.nomeCompleto || nome;
    const isAdmin = decoded.isAdmin || false;

    // Sidebar
    document.getElementById('userName').textContent = nomeCompleto;
    document.getElementById('userEmail').textContent = email;
    document.getElementById('firstName').textContent = nome.split(' ')[0];

    // Seção Home
    document.getElementById('fullName').textContent = nomeCompleto;
    document.getElementById('email').textContent = email;
    document.getElementById('accountType').textContent = isAdmin ? 'Administrador' : 'Usuário Padrão';

    // Edição de Perfil
    document.getElementById('editName').value = nomeCompleto;
    document.getElementById('editEmail').value = email;

    // Data de cadastro (usar data atual como exemplo)
    const hoje = new Date();
    const dataFormatada = hoje.toLocaleDateString('pt-BR');
    document.getElementById('signupDate').textContent = dataFormatada;

    console.log('✓ Dados do usuário carregados com sucesso');
  } catch (erro) {
    console.error('Erro ao carregar dados:', erro);
    mostrarErro('Erro ao carregar dados do usuário');
  }
}

// ================================
// CONFIGURAR EVENTOS
// ================================

function configurarEventos() {
  // Botão de Logout
  document.getElementById('logoutBtn').addEventListener('click', logout);

  // Links do menu sidebar
  document.querySelectorAll('.sidebar-menu a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();

      // Remover classe active de todos
      document.querySelectorAll('.sidebar-menu a').forEach(a => {
        a.classList.remove('active');
      });

      // Adicionar class active ao clicado
      link.classList.add('active');

      // Mostrar a seção correspondente
      const section = link.dataset.section;
      mostrarSecao(section);
    });
  });

  // Fechar menu mobile ao clicar em um link
  document.querySelectorAll('.sidebar-menu a').forEach(link => {
    link.addEventListener('click', () => {
      const sidebar = document.querySelector('.sidebar');
      if (window.innerWidth <= 768) {
        sidebar.classList.remove('active');
      }
    });
  });
}

// ================================
// GERENCIAR SEÇÕES
// ================================

function mostrarSecao(secao) {
  // Ocultar todas as seções
  document.querySelectorAll('main > section').forEach(section => {
    section.style.display = 'none';
  });

  // Mostrar a seção solicitada
  const secaoElement = document.getElementById(`${secao}-section`);
  if (secaoElement) {
    secaoElement.style.display = 'block';
  }
}

// ================================
// LOGOUT
// ================================

async function logout() {
  // Perguntar confirmação
  if (!confirm('Tem certeza que deseja sair?')) {
    return;
  }

  try {
    const token = localStorage.getItem('token');

    // Opcional: Informar o servidor que o usuário fez logout
    // await fetch('http://localhost:3000/api/logout', {
    //   method: 'POST',
    //   headers: {
    //     'Authorization': `Bearer ${token}`,
    //     'Content-Type': 'application/json'
    //   }
    // });

    // Remover token do localStorage
    localStorage.removeItem('token');

    console.log('✓ Usuário desconectado');

    // Redirecionar para login
    window.location.href = './index.html';
  } catch (erro) {
    console.error('Erro ao fazer logout:', erro);

    // Mesmo com erro, remover token e redirecionar
    localStorage.removeItem('token');
    window.location.href = './index.html';
  }
}

// ================================
// FUNÇÕES AUXILIARES
// ================================

function atualizarDataHora() {
  const agora = new Date();
  const opcoes = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };

  const dataHora = agora.toLocaleDateString('pt-BR', opcoes);
  document.getElementById('dateTime').textContent = dataHora;
}

function mostrarErro(mensagem) {
  const mainContent = document.querySelector('.main-content');

  // Remover erro anterior se existir
  const erroExistente = mainContent.querySelector('.form-message');
  if (erroExistente) {
    erroExistente.remove();
  }

  // Criar e adicionar novo erro
  const erroDiv = document.createElement('div');
  erroDiv.className = 'form-message error';
  erroDiv.textContent = mensagem;

  mainContent.insertBefore(erroDiv, mainContent.firstChild);

  // Remover após 5 segundos
  setTimeout(() => {
    if (erroDiv.parentNode) {
      erroDiv.remove();
    }
  }, 5000);
}

// ================================
// VERIFICAÇÃO PERIÓDICA DE TOKEN
// ================================

// Verificar token a cada minuto
setInterval(() => {
  const token = localStorage.getItem('token');

  if (token) {
    const decoded = parseJwt(token);
    if (decoded && decoded.exp) {
      const agora = Math.floor(Date.now() / 1000);
      const tempoRestante = decoded.exp - agora;

      // Se faltam menos de 1 minuto, redirecionar
      if (tempoRestante < 60) {
        console.warn('Token expirará em breve');
        mostrarErro('Sua sessão está expirando. Por favor, faça login novamente.');

        setTimeout(() => {
          logout();
        }, 5000);
      }
    }
  }
}, 60000);

