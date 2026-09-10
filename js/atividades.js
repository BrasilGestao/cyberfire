// ==========================================
// 1. VARIÁVEIS GLOBAIS E DATA
// ==========================================
const campoDataAtiv = document.getElementById('dataAtividade');
if (campoDataAtiv) {
    campoDataAtiv.value = new Date().toLocaleDateString('pt-BR'); 
}

let atividadesGlobais = [];
let atividadesDoDia = []; 

// ==========================================
// 2. ADICIONAR E REMOVER DA LISTA TEMPORÁRIA
// ==========================================
const btnAdicionarLista = document.getElementById('btnAdicionarLista');

if (btnAdicionarLista) {
    btnAdicionarLista.addEventListener('click', function() {
        const posto = document.getElementById('postoTemp')?.value;
        const hrInicio = document.getElementById('horaInicioTemp')?.value;
        const hrFim = document.getElementById('horaFimTemp')?.value;
        const desc = document.getElementById('descricaoTemp')?.value;

        if (!posto || !hrInicio || !hrFim || !desc) {
            if (typeof alertaSistema === 'function') {
                alertaSistema('warning', 'Campos Incompletos', 'Preencha Posto, Horários e Descrição.');
            } else {
                alert('Preencha todos os campos da atividade.');
            }
            return;
        }

        atividadesDoDia.push({ posto, inicio: hrInicio, fim: hrFim, descricao: desc });

        document.getElementById('horaInicioTemp').value = '';
        document.getElementById('horaFimTemp').value = '';
        document.getElementById('descricaoTemp').value = '';

        atualizarListaNaTela();
    });
}

function atualizarListaNaTela() {
    const container = document.getElementById('containerListaTemporaria');
    const ul = document.getElementById('ulAtividadesTemp');
    
    if (!container || !ul) return;

    if (atividadesDoDia.length === 0) {
        container.classList.add('escondido');
        ul.innerHTML = '';
        return;
    }

    container.classList.remove('escondido');
    ul.innerHTML = '';

    atividadesDoDia.forEach((ativ, index) => {
        const li = document.createElement('li');
        li.style.padding = "10px 15px";
        li.style.borderBottom = "1px solid #eee";
        li.style.backgroundColor = index % 2 === 0 ? "#fff" : "#fafafa";
        li.style.display = "flex";
        li.style.justifyContent = "space-between";
        li.style.alignItems = "center";
        
        li.innerHTML = `
            <div>
                <strong style="color: #d32f2f;">[ ${ativ.posto} ]</strong> 
                <strong>⏱️ ${ativ.inicio} às ${ativ.fim}</strong> - ${ativ.descricao}
            </div>
            <button onclick="removerItemDaLista(${index})" style="background: none; border: none; color: #d32f2f; cursor: pointer; font-weight: bold; padding: 4px 8px;" title="Remover item">✕</button>
        `;
        ul.appendChild(li);
    });
}

window.removerItemDaLista = function(index) {
    atividadesDoDia.splice(index, 1);
    atualizarListaNaTela();
};

// ==========================================
// 3. SALVAR RELATÓRIO NO SUPABASE
// ==========================================
const btnSalvarRelatorio = document.getElementById('btnSalvarRelatorio');

if (btnSalvarRelatorio) {
    btnSalvarRelatorio.addEventListener('click', async function() {
        const equipe = document.getElementById('equipeAtiv')?.value;

        if (!equipe) {
            if (typeof alertaSistema === 'function') alertaSistema('warning', 'Equipe Não Informada', 'Informe a Equipe.');
            return;
        }
        
        if (atividadesDoDia.length === 0) {
            if (typeof alertaSistema === 'function') alertaSistema('warning', 'Lista Vazia', 'Adicione ao menos uma atividade.');
            return;
        }

        btnSalvarRelatorio.textContent = "Salvando na Nuvem...";
        btnSalvarRelatorio.disabled = true;

        try {
            let textoDescricaoConsolidada = "";
            atividadesDoDia.forEach(ativ => {
                textoDescricaoConsolidada += `[ POSTO: ${ativ.posto} | ${ativ.inicio} às ${ativ.fim} ] - ${ativ.descricao}\n`;
            });

            const novoRelatorio = {
                data: document.getElementById('dataAtividade')?.value || new Date().toLocaleDateString('pt-BR'),
                equipe: equipe,
                posto: "Diversos Postos",
                hora_inicio: atividadesDoDia[0].inicio,
                hora_fim: atividadesDoDia[atividadesDoDia.length - 1].fim,
                descricao: textoDescricaoConsolidada,
                responsavel: localStorage.getItem('usuarioNome') || 'Sistema'
            };

            if (typeof clienteDB === 'undefined') {
                throw new Error('Conexão com o banco (clienteDB) não encontrada.');
            }

            const { error } = await clienteDB.from('atividades').insert([novoRelatorio]);

            if (error) {
                if (typeof alertaSistema === 'function') alertaSistema('error', 'Falha no Sistema', error.message);
            } else {
                if (typeof alertaSistema === 'function') alertaSistema('success', 'Relatório Finalizado', 'Salvo com sucesso!');
                
                if (document.getElementById('equipeAtiv')) document.getElementById('equipeAtiv').value = '';
                if (document.getElementById('postoTemp')) document.getElementById('postoTemp').value = '';
                atividadesDoDia = []; 
                atualizarListaNaTela();
                carregarAtividades(); 
            }
        } catch(err) {
            if (typeof alertaSistema === 'function') alertaSistema('error', 'Erro Inesperado', err.message);
            console.error(err);
        }
        
        btnSalvarRelatorio.innerHTML = "💾 Salvar Relatório Consolidado da Equipe";
        btnSalvarRelatorio.disabled = false;
    });
}

// ==========================================
// 4. HISTÓRICO, PDF E EXCLUSÃO
// ==========================================
async function carregarAtividades() {
    const listaHtml = document.getElementById('listaAtividades');
    if (!listaHtml) return;

    if (typeof clienteDB === 'undefined') {
        listaHtml.innerHTML = '<p style="color:red;">Aguardando conexão com o banco...</p>';
        return;
    }
    
    const { data, error } = await clienteDB.from('atividades').select('*').order('id', { ascending: false });

    if (error) {
        listaHtml.innerHTML = '<p style="color:red;">Erro ao buscar dados do histórico.</p>'; 
        return;
    }

    atividadesGlobais = data || []; 
    listaHtml.innerHTML = ''; 
    
    if (atividadesGlobais.length === 0) { 
        listaHtml.innerHTML = '<p>Nenhum relatório registrado.</p>'; 
        return; 
    }

    const perfilLogado = localStorage.getItem('usuarioPerfil');

    atividadesGlobais.forEach(function(relatorio) {
        const div = document.createElement('div');
        div.className = 'item-historico';
        const descricaoFormatada = (relatorio.descricao || '').replace(/\n/g, '<br>');

        let botaoExcluirHtml = '';
        if (perfilLogado === 'admin') {
            botaoExcluirHtml = `<button onclick="excluirAtividade(${relatorio.id})" style="background: transparent; color: #d32f2f; border: 1px solid #d32f2f; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: bold;">Excluir</button>`;
        }

        div.innerHTML = `
            <div class="item-cabecalho">
                <strong>${relatorio.data} - Relatório da Equipe: ${relatorio.equipe}</strong>
                <span>Turno Total: ${relatorio.hora_inicio} às ${relatorio.hora_fim}</span>
            </div>
            <div class="item-corpo">
                <div style="background: #f4f4f4; padding: 10px; border-radius: 6px; font-size: 13px; margin: 10px 0;">
                    ${descricaoFormatada}
                </div>
                <hr style="margin: 10px 0; border: 0; border-top: 1px dashed #ccc;">
                <p><small><strong>Fechado por:</strong> ${relatorio.responsavel}</small></p>
                
                <div style="display: flex; gap: 10px; margin-top: 15px;">
                    <button onclick="gerarPDFAtividade(${relatorio.id})" class="btn-pdf" style="margin: 0;">Baixar Relatório (PDF)</button>
                    ${botaoExcluirHtml}
                </div>
            </div>
        `;
        listaHtml.appendChild(div);
    });
}

window.excluirAtividade = async function(id) {
    if (confirm("ATENÇÃO ADMIN: Tem certeza que deseja EXCLUIR este relatório permanentemente?")) {
        if (typeof clienteDB === 'undefined') return;
        const { error } = await clienteDB.from('atividades').delete().eq('id', id);
        if (error) {
            if (typeof alertaSistema === 'function') alertaSistema('error', 'Falha ao Excluir', error.message);
        } else {
            if (typeof alertaSistema === 'function') alertaSistema('success', 'Relatório Excluído', 'Removido com sucesso.');
            carregarAtividades();
        }
    }
};

window.gerarPDFAtividade = function(idAtiv) {
    const p = atividadesGlobais.find(item => item.id === idAtiv);
    if (!p) return;

    const urlLogo = "https://via.placeholder.com/150x50/d32f2f/ffffff?text=CYBERFIRE";
    
    const listaFormatada = (p.descricao || '').split('\n').filter(linha => linha.trim() !== '').map(linha => {
        return `<div style="padding: 8px; border-bottom: 1px solid #eee;">${linha}</div>`;
    }).join('');

    const conteudoPDF = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Relatorio_Equipe_${(p.data || '').replace(/\//g, '-')}</title>
            <style>
                @page { margin: 10mm; size: A4 portrait; }
                body { font-family: 'Segoe UI', Arial, sans-serif; color: #111; font-size: 12px; line-height: 1.4; margin: 0; padding: 0; }
                .header-pdf { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #d32f2f; padding-bottom: 15px; margin-bottom: 20px; }
                .header-pdf h2 { color: #d32f2f; margin: 0; font-size: 18px; text-transform: uppercase; }
                .linha-info { background: #f9f9f9; padding: 10px; border: 1px solid #ddd; margin-bottom: 15px; display: flex; justify-content: space-between; border-radius: 4px; }
                .titulo-sessao { background-color: #0f0f11; color: #fff; padding: 8px 10px; font-size: 13px; font-weight: bold; margin-bottom: 10px; border-radius: 4px; }
                .caixa-lista { border: 1px solid #ccc; border-radius: 4px; background: #fff; margin-bottom: 20px; }
                .assinatura { margin-top: 40px; text-align: center; border-top: 1px solid #ccc; width: 50%; padding-top: 10px; margin-left: auto; margin-right: auto; }
                .footer { text-align: center; margin-top: 30px; font-size: 10px; color: #888; border-top: 1px dashed #ccc; padding-top: 10px; }
            </style>
        </head>
        <body>
            <div class="header-pdf">
                <img src="${urlLogo}" alt="CyberFire" style="height: 40px;">
                <div style="text-align: right;">
                    <h2>Relatório de Operações</h2>
                    <p>Controle Operacional Consolidado</p>
                </div>
            </div>
            
            <div class="linha-info">
                <div><strong>DATA:</strong> ${p.data}</div>
                <div><strong>EQUIPE LOGADA:</strong> <span style="color: #d32f2f; font-weight: bold; font-size: 14px;">${p.equipe}</span></div>
            </div>

            <div class="titulo-sessao">ATIVIDADES E VISTORIAS DO TURNO</div>
            
            <div class="caixa-lista">
                ${listaFormatada}
            </div>

            <div class="assinatura">
                <strong>${p.responsavel}</strong><br>
                <span style="font-size: 10px; color: #555;">Fechamento Eletrônico de Relatório</span>
            </div>

            <div class="footer">
                Documento de validade administrativa assinado eletronicamente via Banco de Dados Seguro. Reg. ID: #${p.id} <br>
                <strong>CYBERFIRE SYSTEM &copy; 2026</strong>
            </div>
            <script> window.onload = function() { window.print(); } </script>
        </body>
        </html>
    `;

    const janelaPDF = window.open('', '_blank');
    if (janelaPDF) {
        janelaPDF.document.write(conteudoPDF);
        janelaPDF.document.close();
    }
};

// Executa o carregamento inicial
document.addEventListener('DOMContentLoaded', () => {
    carregarAtividades();
});