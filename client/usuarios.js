// ================================
// INICIALIZAÇÃO
// ================================

let todosUsuarios = [];
let usuarioLogado = null;

document.addEventListener('DOMContentLoaded', () => {
  usuarioLogado = verificarAutenticacao();
  if (!usuarioLogado) return;

  configurarEventos();
  atualizarDataHora();
  setInterval(atualizarDataHora, 1000);

  if (usuarioLogado.admin) {
    carregarTodosUsuarios();
  } else {
    carregarProprioUsuario();
  }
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
  if (!token) { window.location.href = './index.html'; return null; }

  const decoded = parseJwt(token);
  if (!decoded?.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
    localStorage.removeItem('token');
    window.location.href = './index.html';
    return null;
  }

  document.getElementById('userEmail').textContent = decoded.email;
  return decoded;
}

// ================================
// CARREGAR DADOS
// ================================

async function carregarTodosUsuarios() {
  const container = document.getElementById('tableContainer');
  document.getElementById('searchBar').style.display = 'flex';
  container.innerHTML = '<p style="color: var(--text-gray); text-align: center; padding: 2rem;">Carregando...</p>';

  try {
    const { ok, data } = await Api.listarUsuarios();

    if (!ok) {
      container.innerHTML = `<p class="form-message error">${data?.mensagem || 'Erro ao carregar usuários.'}</p>`;
      return;
    }

    todosUsuarios = data.dados.usuarios ?? [];

    const eu = todosUsuarios.find(u => u.id === usuarioLogado.id);
    if (eu) document.getElementById('userName').textContent = `${eu.nome} ${eu.sobreNome}`;

    // Manter o termo de pesquisa atual ao recarregar após uma ação
    const termo = document.getElementById('searchInput').value.trim().toLowerCase();
    const lista = termo ? filtrarUsuarios(termo) : todosUsuarios;
    atualizarContador(lista.length, todosUsuarios.length);
    renderTabela(lista, true);
  } catch (_) {
    container.innerHTML = '<p class="form-message error">Erro ao conectar com o servidor.</p>';
  }
}

async function carregarProprioUsuario() {
  const container = document.getElementById('tableContainer');
  document.getElementById('searchBar').style.display = 'none';

  try {
    const { ok, data } = await Api.buscarUsuario(usuarioLogado.id);

    if (!ok) {
      container.innerHTML = `<p class="form-message error">${data?.mensagem || 'Erro ao carregar dados.'}</p>`;
      return;
    }

    const usuario = data.dados.usuario;
    document.getElementById('userName').textContent = `${usuario.nome} ${usuario.sobreNome}`;

    atualizarContador(1, 1);
    renderTabela([usuario], false);
  } catch (_) {
    container.innerHTML = '<p class="form-message error">Erro ao conectar com o servidor.</p>';
  }
}

// ================================
// RENDERIZAR TABELA
// ================================

function renderTabela(usuarios, comAcoes) {
  const container = document.getElementById('tableContainer');

  if (usuarios.length === 0) {
    container.innerHTML = '<p style="color: var(--text-gray); text-align: center; padding: 2rem;">Nenhum usuario encontrado.</p>';
    return;
  }

  const linhas = usuarios.map(u => {
    const nomeCompleto = `${u.nome} ${u.sobreNome}`;
    const tipo = u.usuarioAdmin
      ? '<span class="badge badge-admin">Admin</span>'
      : '<span class="badge badge-user">Usuario</span>';
    const status = u.banido
      ? '<span class="badge badge-banned">Banido</span>'
      : u.ativo
        ? '<span class="badge badge-active">Ativo</span>'
        : '<span class="badge badge-inactive">Inativo</span>';
    const dataCadastro = u.dataCadastro
      ? new Date(u.dataCadastro).toLocaleDateString('pt-BR')
      : '--';

    let acoesHtml = '';
    if (comAcoes) {
      const ehSelf = u.id === usuarioLogado.id;
      const podeDesativar = !ehSelf && u.ativo && !u.banido;
      const podeDeletar = !ehSelf;

      const iconDesativar = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>`;
      const iconReativar = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`;
      const iconDeletar = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>`;

      const podeReativar = !ehSelf && !u.ativo && !u.banido;

      const btnDesativar = podeDesativar
        ? `<button class="btn-action btn-deactivate" data-action="desativar" data-id="${u.id}" data-nome="${nomeCompleto}" title="Desativar conta">${iconDesativar} Desativar</button>`
        : '';
      const btnReativar = podeReativar
        ? `<button class="btn-action btn-reactivate" data-action="reativar" data-id="${u.id}" data-nome="${nomeCompleto}" title="Reativar conta">${iconReativar} Reativar</button>`
        : '';
      const btnDeletar = podeDeletar
        ? `<button class="btn-action btn-delete delete" data-action="deletar" data-id="${u.id}" data-nome="${nomeCompleto}" title="Deletar usuário">${iconDeletar} Deletar</button>`
        : '';

      acoesHtml = `<td><div class="acoes-cell">${btnDesativar}${btnReativar}${btnDeletar}</div></td>`;
    }

    return `
      <tr>
        <td>${u.id}</td>
        <td>${nomeCompleto}</td>
        <td>${u.email}</td>
        <td>${tipo}</td>
        <td>${status}</td>
        <td>${dataCadastro}</td>
        ${acoesHtml}
      </tr>`;
  }).join('');

  const thAcoes = comAcoes ? '<th>Acoes</th>' : '';

  container.innerHTML = `
    <div class="table-wrapper">
      <table class="users-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Nome</th>
            <th>Email</th>
            <th>Tipo</th>
            <th>Status</th>
            <th>Cadastro</th>
            ${thAcoes}
          </tr>
        </thead>
        <tbody id="tabelaBody">${linhas}</tbody>
      </table>
    </div>`;
}

// ================================
// AÇÕES DE GERENCIAMENTO
// ================================

async function desativarUsuario(id, nome) {
  if (!confirm(`Desativar a conta de "${nome}"?\n\nO usuário não poderá mais fazer login.`)) return;

  try {
    const { ok, data } = await Api.desativarUsuario(id);
    if (ok) {
      mostrarToast(data?.mensagem || 'Usuário desativado com sucesso.', 'success');
      await carregarTodosUsuarios();
    } else {
      mostrarToast(data?.mensagem || 'Erro ao desativar usuário.', 'error');
    }
  } catch (_) {
    mostrarToast('Erro ao conectar com o servidor.', 'error');
  }
}

async function reativarUsuario(id, nome) {
  if (!confirm(`Reativar a conta de "${nome}"?\n\nO usuário voltará a ter acesso ao sistema.`)) return;

  try {
    const { ok, data } = await Api.reativarUsuario(id);
    if (ok) {
      mostrarToast(data?.mensagem || 'Usuário reativado com sucesso.', 'success');
      await carregarTodosUsuarios();
    } else {
      mostrarToast(data?.mensagem || 'Erro ao reativar usuário.', 'error');
    }
  } catch (_) {
    mostrarToast('Erro ao conectar com o servidor.', 'error');
  }
}

async function deletarUsuario(id, nome) {
  if (!confirm(`Deletar permanentemente a conta de "${nome}"?\n\nEsta ação não pode ser desfeita.`)) return;

  try {
    const { ok, data } = await Api.deletarUsuario(id);
    if (ok) {
      mostrarToast(data?.mensagem || 'Usuário deletado com sucesso.', 'success');
      await carregarTodosUsuarios();
    } else {
      mostrarToast(data?.mensagem || 'Erro ao deletar usuário.', 'error');
    }
  } catch (_) {
    mostrarToast('Erro ao conectar com o servidor.', 'error');
  }
}

// ================================
// PESQUISA E EVENTOS
// ================================

function filtrarUsuarios(termo) {
  return todosUsuarios.filter(u =>
    String(u.id) === termo || u.email.toLowerCase().includes(termo)
  );
}

function configurarEventos() {
  document.getElementById('logoutBtn').addEventListener('click', logout);

  document.getElementById('searchInput').addEventListener('input', function () {
    const termo = this.value.trim().toLowerCase();
    const lista = termo ? filtrarUsuarios(termo) : todosUsuarios;
    atualizarContador(lista.length, todosUsuarios.length);
    renderTabela(lista, true);
  });

  // Delegação de eventos para os botões da tabela
  document.getElementById('tableContainer').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const id = parseInt(btn.dataset.id);
    const nome = btn.dataset.nome;

    if (btn.dataset.action === 'desativar') desativarUsuario(id, nome);
    if (btn.dataset.action === 'reativar') reativarUsuario(id, nome);
    if (btn.dataset.action === 'deletar') deletarUsuario(id, nome);
  });
}

function atualizarContador(exibindo, total) {
  const el = document.getElementById('searchCount');
  if (!el) return;
  el.textContent = exibindo === total
    ? `${total} usuario${total !== 1 ? 's' : ''}`
    : `${exibindo} de ${total} usuario${total !== 1 ? 's' : ''}`;
}

// ================================
// TOAST DE FEEDBACK
// ================================

function mostrarToast(mensagem, tipo = 'info') {
  const anterior = document.querySelector('.toast-flutuante');
  if (anterior) anterior.remove();

  const div = document.createElement('div');
  div.className = `form-message ${tipo} toast-flutuante`;
  div.textContent = mensagem;
  document.body.appendChild(div);

  setTimeout(() => { if (div.parentNode) div.remove(); }, 4000);
}

// ================================
// LOGOUT
// ================================

async function logout() {
  if (!confirm('Tem certeza que deseja sair?')) return;
  try { await Api.logout(); } catch (_) { /* continuar mesmo com erro */ }
  localStorage.removeItem('token');
  window.location.href = './index.html';
}

// ================================
// DATA/HORA
// ================================

function atualizarDataHora() {
  const el = document.getElementById('dateTime');
  if (!el) return;
  el.textContent = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}
