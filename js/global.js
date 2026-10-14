// ==========================================
// 0. SISTEMA DE ALERTAS (GLOBAL)
// ==========================================
// Função para gerar alertas bonitos (SweetAlert2)
// Movida para o topo para que o resto do código possa usá-la sem erros
window.alertaSistema = function(icone, titulo, texto) {
    if (typeof Swal !== 'undefined') {
        Swal.fire({ icon: icone, title: titulo, text: texto, confirmButtonColor: '#d32f2f' });
    } else {
        alert(titulo + "\n" + texto); // Fallback caso a internet caia
    }
};

// ==========================================
// 1. CONEXÃO COM O SUPABASE (GLOBAL)
// ==========================================
if (typeof supabase === 'undefined') {
    alertaSistema('error', 'Erro Crítico', 'A biblioteca do Supabase não foi carregada no HTML!');
}

const supabaseUrl = 'https://cfdvljqtlblwnqoaiioz.supabase.co'; 
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNmZHZsanF0bGJsd25xb2FpaW96Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc4MzkxNDYsImV4cCI6MjEwMzQxNTE0Nn0.0e-HQlHuqNmIIMPx0j7gMjCW86fjIQcy5ygghOt8EUs'; 

// Variável global para ser usada em todos os outros arquivos JS
const clienteDB = supabase.createClient(supabaseUrl, supabaseKey);

// ==========================================
// 2. SEGURANÇA E AUTENTICAÇÃO (GLOBAL)
// ==========================================
if (!localStorage.getItem('usuarioNome') && !window.location.pathname.includes('index.html')) {
    window.location.href = 'index.html';
}

const btnSair = document.getElementById('btnSair');
if(btnSair) {
    btnSair.addEventListener('click', function() {
        localStorage.clear();
        window.location.href = 'index.html';
    });
}

// Trava Rígida de Administração (Inclusão das páginas restritas)
const perfilLogado = localStorage.getItem('usuarioPerfil');
if (perfilLogado !== 'admin') {
    const menuItensAdmin = document.querySelectorAll('.admin-only');
    menuItensAdmin.forEach(item => item.style.display = 'none');
    
    const paginasRestritas = ['admin.html', 'folha-ponto.html'];
    const paginaAtualRota = window.location.pathname.split('/').pop();

    if (paginasRestritas.includes(paginaAtualRota)) {
        alertaSistema('error', 'Acesso Negado', 'Área restrita à Administração.');
        window.location.href = 'home.html';
    }
}

// ==========================================
// 3. MENU LATERAL DINÂMICO
// ==========================================
function construirMenu() {
    const menuLateral = document.getElementById('menuLateral');
    if(!menuLateral) return;
    
    // Descobre em qual página estamos
    const paginaAtual = window.location.pathname.split('/').pop() || 'home.html';
    const perfil = localStorage.getItem('usuarioPerfil');

    // Itens que todos veem
    let menuHtml = `
        <div class="sidebar-logo">
            <img src="img/logo.png" alt="CyberFire" id="logoEmpresa">
        </div>
        <div class="sidebar-menu">
            <a href="home.html" class="menu-item ${paginaAtual === 'home.html' ? 'ativo' : ''}">
                <span class="material-symbols-outlined">dashboard</span> <span class="menu-texto">Início (Dashboard)</span>
            </a>
            <a href="painel.html" class="menu-item ${paginaAtual === 'painel.html' ? 'ativo' : ''}">
                <span class="material-symbols-outlined">assignment</span> <span class="menu-texto">Passagem de Plantão</span>
            </a>
            <a href="atividades.html" class="menu-item ${paginaAtual === 'atividades.html' ? 'ativo' : ''}">
                <span class="material-symbols-outlined">fact_check</span> <span class="menu-texto">Registro de Atividades</span>
            </a>
    `;

    // Itens exclusivos para ADMIN
    if(perfil === 'admin') {
        menuHtml += `
            <a href="equipes.html" class="menu-item ${paginaAtual === 'equipes.html' ? 'ativo' : ''}">
                <span class="material-symbols-outlined">badge</span> <span class="menu-texto">Equipes e Efetivo</span>
            </a>
            <a href="folha-ponto.html" class="menu-item ${paginaAtual === 'folha-ponto.html' ? 'ativo' : ''}">
                <span class="material-symbols-outlined">description</span> <span class="menu-texto">Folha de Ponto</span>
            </a>
            <a href="admin.html" class="menu-item ${paginaAtual === 'admin.html' ? 'ativo' : ''}">
                <span class="material-symbols-outlined">settings</span> <span class="menu-texto">Administração</span>
            </a>
        `;
    }

    menuHtml += `</div>`;
    menuLateral.innerHTML = menuHtml;
}

// Chama a função para construir o menu na tela
construirMenu();

// Lógica do botão de abrir/fechar o menu
const btnToggle = document.getElementById('btnToggleMenu');
const menuLateralElemento = document.getElementById('menuLateral');

if(btnToggle && menuLateralElemento) {
    btnToggle.innerHTML = menuLateralElemento.classList.contains('recolhido') ? '❯' : '❮'; 
    btnToggle.addEventListener('click', () => {
        menuLateralElemento.classList.toggle('recolhido');
        btnToggle.innerHTML = menuLateralElemento.classList.contains('recolhido') ? '❯' : '❮'; 
    });
}

// ==========================================
// 4. ATUALIZAR NOME NA TOPBAR (GLOBAL)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    const spanNomeUsuario = document.getElementById('nomeUsuario');
    if (spanNomeUsuario) {
        const nomeCompleto = localStorage.getItem('usuarioNome') || 'Bombeiro';
        spanNomeUsuario.textContent = nomeCompleto.split(' ')[0]; // Pega apenas o primeiro nome
    }
});