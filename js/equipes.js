// ==========================================
// PROTEÇÃO DE ACESSO (SÓ ADMIN)
// ==========================================
const perfilAcessoEquipes = localStorage.getItem('usuarioPerfil');
if (perfilAcessoEquipes !== 'admin') {
    alertaSistema('error', 'Acesso Negado', 'Apenas administradores podem acessar a gestão de equipes e crachás.');
    window.location.href = 'home.html';
}

// ==========================================
// GESTÃO DE EQUIPES, CRACHÁS COM FOTO E PDF EM LOTE
// ==========================================
const gridEquipes = document.getElementById('gridEquipes');
let efetivoGlobal = [];

async function carregarEfetivoParaCrachas() {
    if (!gridEquipes) return;

    gridEquipes.innerHTML = '<p style="grid-column: 1 / -1; text-align: center;">Buscando efetivo na nuvem...</p>';

    const { data, error } = await clienteDB
        .from('usuarios')
        .select('*')
        .order('nome', { ascending: true }); // clienteDB vem do global.js!

    if (error) {
        gridEquipes.innerHTML = '<p style="color:red; grid-column: 1 / -1; text-align: center;">Erro ao buscar efetivo.</p>';
        return;
    }

    efetivoGlobal = data;
    desenharCrachas(efetivoGlobal);
}

function desenharCrachas(lista) {
    if (!gridEquipes) return;
    gridEquipes.innerHTML = '';

    if (lista.length === 0) {
        gridEquipes.innerHTML = '<p style="grid-column: 1 / -1; text-align: center;">Nenhum membro encontrado.</p>';
        return;
    }

    lista.forEach(user => {
        const imgSource = user.foto ? user.foto : `https://ui-avatars.com/api/?name=${encodeURIComponent(user.nome)}&background=ffffff&color=0f0f11&size=128&bold=true`;
        const cargoTexto = user.perfil === 'admin' ? 'ADMINISTRADOR' : 'BOMBEIRO CIVIL';
        const cpfFormatado = user.cpf ? user.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : 'N/A';

        const divCracha = document.createElement('div');
        divCracha.className = 'cracha';
        divCracha.style.display = 'flex';
        divCracha.style.flexDirection = 'column';
        divCracha.style.alignItems = 'center';
        divCracha.style.paddingTop = '15px';
        divCracha.style.position = 'relative';
        
        divCracha.innerHTML = `
            <div style="position: absolute; top: 12px; left: 12px; z-index: 10;">
                <input type="checkbox" class="check-cracha" value="${user.id}" style="width: 18px; height: 18px; cursor: pointer; accent-color: #d32f2f;">
            </div>
            
            <div id="cracha_html_${user.id}" style="width: 344px; height: 216px; background-color: #0f0f11; display: flex; border-top: 4px solid #d32f2f; box-sizing: border-box; overflow: hidden; margin: 0 auto; font-family: 'Segoe UI', Arial, sans-serif;">
                
                <div style="width: 130px; height: 100%; border-right: 1px solid #1f1f22; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 10px; box-sizing: border-box;">
                    <div style="width: 85px; height: 85px; min-height: 85px; border-radius: 50%; border: 3px solid #d32f2f; overflow: hidden; background-color: #222; display: flex; justify-content: center; align-items: center; margin-bottom: 15px; box-shadow: 0 4px 10px rgba(0,0,0,0.5);">
                        <img src="${imgSource}" alt="Foto" style="width: 100%; height: 100%; object-fit: cover;">
                    </div>
                    <div style="height: 35px; display: flex; justify-content: center; align-items: center;">
                        <img src="img/logo.bg.png" alt="Brasil Gestão" style="max-height: 100%; max-width: 100px; object-fit: contain;">
                    </div>
                </div>
                
                <div style="width: 214px; height: 100%; padding: 15px; display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box;">
                    <div style="height: 45px; display: flex; align-items: flex-start;">
                        <img src="img/logo.png" alt="CyberFire" style="max-height: 100%; max-width: 160px; object-fit: contain;">
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 4px; margin-top: auto;">
                        <div style="font-size: 16px; font-weight: bold; color: #ffffff; line-height: 1.1;">${user.nome}</div>
                        <div style="font-size: 10px; color: #d32f2f; font-weight: bold; letter-spacing: 0.5px; margin-bottom: 5px;">${cargoTexto}</div>
                        <div style="display: flex; flex-direction: column; gap: 4px;">
                            <div style="font-size: 9px; background-color: #1a1a1d; padding: 4px 8px; border-radius: 4px; border: 1px solid #333; font-weight: bold; color: #ccc; width: fit-content;">CPF: ${cpfFormatado}</div>
                            <div style="font-size: 9px; background-color: #1a1a1d; padding: 4px 8px; border-radius: 4px; border: 1px solid #333; font-weight: bold; color: #ccc; width: fit-content;">MAT: ${user.matricula || 'N/A'}</div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="cracha-footer" style="padding: 12px; background: #ffffff; text-align: center; width: 100%; margin-top: 5px;">
                <button class="btn-pdf" style="margin:0; width: 344px; background-color: #111; color: #fff;" onclick="exportarCrachaPdf('${user.id}', '${user.nome}')">
                    <span class="material-symbols-outlined" style="font-size: 16px; vertical-align: middle;">badge</span> Baixar Credencial
                </button>
            </div>
        `;
        gridEquipes.appendChild(divCracha);
    });
}

window.filtrarEfetivo = function() {
    const termoBusca = document.getElementById('buscaEfetivo').value.toLowerCase();
    const filtroPerfil = document.getElementById('filtroPerfilEfetivo').value;

    const listaFiltrada = efetivoGlobal.filter(user => {
        const nomeMatricula = (user.nome + ' ' + (user.matricula || '') + ' ' + (user.cpf || '')).toLowerCase();
        const passaBusca = nomeMatricula.includes(termoBusca);
        const passaPerfil = filtroPerfil ? user.perfil === filtroPerfil : true;
        return passaBusca && passaPerfil;
    });
    desenharCrachas(listaFiltrada);
}

window.exportarCrachaPdf = function(idUser, nomeUser) {
    const elemento = document.getElementById(`cracha_html_${idUser}`);
    const opt = {
        margin: 0, 
        filename: `Credencial_${nomeUser.replace(/\s+/g, '_')}.pdf`,
        image: { type: 'jpeg', quality: 1.0 },
        html2canvas: { scale: 4, useCORS: true, backgroundColor: '#0f0f11', width: 344, height: 216 },
        jsPDF: { unit: 'mm', format: [86, 54], orientation: 'landscape' } 
    };
    html2pdf().set(opt).from(elemento.outerHTML).save();
}

window.exportarLotePdf = function() {
    const checkboxes = document.querySelectorAll('.check-cracha:checked');
    if(checkboxes.length === 0) { alertaSistema('warning', 'Nenhum Selecionado', 'Selecione pelo menos um membro marcando a caixinha!'); return; }

    let htmlLote = '<div style="width: 344px; background-color: #0f0f11;">';
    checkboxes.forEach((box, index) => {
        const idUser = box.value;
        const elemento = document.getElementById(`cracha_html_${idUser}`);
        const pageBreak = index < checkboxes.length - 1 ? 'page-break-after: always;' : '';
        htmlLote += `<div style="width: 344px; height: 216px; ${pageBreak}">${elemento.outerHTML}</div>`;
    });
    htmlLote += '</div>';

    const opt = {
        margin: 0,
        filename: `Lote_Credenciais_CyberFire.pdf`,
        image: { type: 'jpeg', quality: 1.0 },
        html2canvas: { scale: 4, useCORS: true, backgroundColor: '#0f0f11' },
        jsPDF: { unit: 'mm', format: [86, 54], orientation: 'landscape' } 
    };
    html2pdf().set(opt).from(htmlLote).save();
}

// Inicializa a página
carregarEfetivoParaCrachas();