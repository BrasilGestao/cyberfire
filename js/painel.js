// ==========================================
// 0. DATA AUTOMÁTICA DO PLANTÃO
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    const campoDataAuto = document.getElementById('dataAutomatica');
    if (campoDataAuto) {
        campoDataAuto.value = new Date().toLocaleDateString('pt-BR');
    }
    carregarHistorico();
});

// ==========================================
// SALVAR O PLANTÃO NA NUVEM
// ==========================================
const formPlantao = document.getElementById('formPlantao');
let plantoesGlobais = [];

if (formPlantao) {
    formPlantao.addEventListener('submit', async function(event) {
        event.preventDefault(); 
        const pinPassou = document.getElementById('passouPin').value;
        const pinRecebeu = document.getElementById('recebeuPin').value;

        if (pinPassou.length !== 6 || pinRecebeu.length !== 6) {
            alertaSistema('warning', 'Atenção', 'Os PINs de assinatura devem ter exatamente 6 números.'); 
            return; 
        }

        const btnSalvar = document.querySelector('.btn-salvar');
        btnSalvar.textContent = "Verificando Assinaturas..."; 
        btnSalvar.disabled = true;

        try {
            const { data: dadosPassou, error: erroPassou } = await clienteDB.from('usuarios').select('nome').eq('pin', pinPassou);
            if (erroPassou || !dadosPassou || dadosPassou.length === 0) { 
                alertaSistema('error', 'PIN Inválido', 'PIN de PASSAGEM incorreto!'); 
                btnSalvar.textContent = "Registrar e Assinar Plantão"; 
                btnSalvar.disabled = false; 
                return; 
            }

            const { data: dadosRecebeu, error: erroRecebeu } = await clienteDB.from('usuarios').select('nome').eq('pin', pinRecebeu);
            if (erroRecebeu || !dadosRecebeu || dadosRecebeu.length === 0) { 
                alertaSistema('error', 'PIN Inválido', 'PIN de ASSUNÇÃO incorreto!'); 
                btnSalvar.textContent = "Registrar e Assinar Plantão"; 
                btnSalvar.disabled = false; 
                return; 
            }

            const novoRegistro = {
                data: document.getElementById('dataAutomatica').value,
                turno: document.getElementById('turno').value,
                time_equipe: document.getElementById('time').value,
                efetivo: document.getElementById('efetivoTotal').value,
                trocas_plantao: document.getElementById('trocasPlantao').value,
                hora_extra: document.getElementById('horaExtra').value,
                folga_programada: document.getElementById('folgaProgramada').value,
                obs_efetivo: document.getElementById('obsEfetivo').value,
                prev1: document.getElementById('prev1').value,
                prev2: document.getElementById('prev2').value,
                condutor1: document.getElementById('condutor1').value,
                condutor2: document.getElementById('condutor2').value,
                recados: document.getElementById('recados').value,
                treino_data: document.getElementById('treinoData').value,
                treino_local: document.getElementById('treinoLocal').value,
                treino_hora: document.getElementById('treinoHora').value,
                treino_materia: document.getElementById('treinoMateria').value,
                passou_nome: dadosPassou[0].nome,
                recebeu_nome: dadosRecebeu[0].nome,
                data_hora_assinatura: new Date().toLocaleString('pt-BR'),
                aviso_mauricio: document.getElementById('avisoMauricio').checked,
                aviso_jeferson: document.getElementById('avisoJeferson').checked
            };

            const { error } = await clienteDB.from('plantoes').insert([novoRegistro]);
            if (error) { 
                alertaSistema('error', 'Erro ao Salvar', error.message); 
                btnSalvar.textContent = "Registrar e Assinar Plantão"; 
                btnSalvar.disabled = false; 
            } else { 
                alertaSistema('success', 'Sucesso', 'Plantão oficializado no CyberFire!'); 
                setTimeout(() => window.location.reload(), 1500);
            }
        } catch (err) {
            alertaSistema('error', 'Erro Inesperado', err.message);
            btnSalvar.textContent = "Registrar e Assinar Plantão"; 
            btnSalvar.disabled = false;
        }
    });
}

// ==========================================
// BUSCAR E FILTRAR HISTÓRICO DE PLANTÃO
// ==========================================
async function carregarHistorico() {
    const listaPlantoes = document.getElementById('listaPlantoes');
    if (listaPlantoes) listaPlantoes.innerHTML = '<p style="text-align:center;">Buscando histórico na nuvem...</p>'; 
    
    const { data, error } = await clienteDB.from('plantoes').select('*').order('id', { ascending: false });

    if (error) {
        if (listaPlantoes) listaPlantoes.innerHTML = '<p style="color:red; text-align:center;">Erro ao buscar dados.</p>';
        return;
    }

    plantoesGlobais = data || []; 
    if (listaPlantoes) desenharLista(plantoesGlobais);
}

function desenharLista(lista) {
    const listaPlantoes = document.getElementById('listaPlantoes');
    if (!listaPlantoes) return;
    listaPlantoes.innerHTML = ''; 

    if (lista.length === 0) { 
        listaPlantoes.innerHTML = '<p style="text-align:center;">Nenhum plantão encontrado.</p>'; 
        return; 
    }

    lista.forEach(function(plantao) {
        const cardPlantao = document.createElement('div');
        cardPlantao.className = 'item-historico';
        cardPlantao.innerHTML = `
            <div class="item-cabecalho"><strong>${plantao.data} - Turno ${plantao.turno} | Time ${plantao.time_equipe}</strong><span>Efetivo: ${plantao.efetivo}</span></div>
            <div class="item-corpo">
                <p><strong>Recados/Orientações:</strong> ${plantao.recados ? plantao.recados.substring(0, 50) : ''}...</p>
                <hr style="margin: 10px 0; border: 0; border-top: 1px dashed #ccc;">
                <p><small><strong>Passou:</strong> ${plantao.passou_nome} | <strong>Assumiu:</strong> ${plantao.recebeu_nome}</small></p>
                <button onclick="gerarPDF(${plantao.id})" class="btn-pdf">Gerar Documento Oficial (PDF)</button>
            </div>
        `;
        listaPlantoes.appendChild(cardPlantao);
    });
}

window.aplicarFiltros = function() {
    const fData = document.getElementById('filtroData').value.trim();
    const fTurno = document.getElementById('filtroTurno').value;
    const fEquipe = document.getElementById('filtroEquipe').value;

    const listaFiltrada = plantoesGlobais.filter(plantao => {
        let pData = true, pTurno = true, pEquipe = true;
        if (fData) pData = plantao.data.includes(fData);
        if (fTurno) pTurno = plantao.turno === fTurno;
        if (fEquipe) pEquipe = plantao.time_equipe === fEquipe;
        return pData && pTurno && pEquipe;
    });
    desenharLista(listaFiltrada);
}

window.limparFiltros = function() {
    document.getElementById('filtroData').value = '';
    document.getElementById('filtroTurno').value = '';
    document.getElementById('filtroEquipe').value = '';
    desenharLista(plantoesGlobais);
}

// ==========================================
// GERADOR DE PDF - RELATÓRIO DO PLANTÃO
// ==========================================
window.gerarPDF = function(idPlantao) {
    const p = plantoesGlobais.find(item => item.id === idPlantao);
    if (!p) return;

    const checkMauricio = p.aviso_mauricio ? '[ X ]' : '[   ]';
    const checkJeferson = p.aviso_jeferson ? '[ X ]' : '[   ]';
    const urlLogo = "https://via.placeholder.com/150x50/d32f2f/ffffff?text=CYBERFIRE";

    const conteudoPDF = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Plantao_${p.time_equipe}_${p.data.replace(/\//g, '-')}</title>
            <style>
                @page { margin: 10mm; size: A4; }
                body { font-family: 'Segoe UI', Helvetica, Arial, sans-serif; color: #222; font-size: 11px; line-height: 1.3; margin: 0; padding: 0; }
                .header-pdf { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0a0a0a; padding-bottom: 10px; margin-bottom: 10px; }
                .header-pdf img { max-height: 45px; }
                .header-pdf h2 { color: #d32f2f; margin: 0; font-size: 18px; text-transform: uppercase; font-weight: 800; }
                .header-pdf p { color: #555; margin: 2px 0 0 0; font-size: 12px; font-weight: bold; }
                .section-title { background-color: #f4f4f4; border-left: 4px solid #d32f2f; padding: 6px 8px; font-size: 12px; font-weight: bold; margin: 12px 0 5px 0; page-break-after: avoid; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 10px; page-break-inside: avoid; }
                td, th { border: 1px solid #ddd; padding: 6px; text-align: left; vertical-align: top; }
                th { background-color: #0a0a0a; color: #fff; font-size: 10px; text-transform: uppercase;}
                .info-box { border: 1px solid #ddd; background-color: #f9f9f9; padding: 8px 10px; min-height: 40px; white-space: pre-wrap; margin-bottom: 10px; border-radius: 4px; }
                .assinaturas { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; page-break-inside: avoid; }
                .ass-box { border: 1px solid #ddd; padding: 12px; border-radius: 4px; background-color: #fafafa; }
                .ass-box h4 { margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase;}
                .selo-texto { font-size: 9px; color: #777; display: block; margin-top: 6px; border-top: 1px dashed #ccc; padding-top: 4px; }
                .footer-pdf { text-align: center; font-size: 9px; color: #888; margin-top: 20px; border-top: 1px solid #eee; padding-top: 5px; }
            </style>
        </head>
        <body>
            <div class="header-pdf">
                <img src="${urlLogo}" alt="CyberFire">
                <div style="text-align: right;"><h2>Relatório Operacional</h2><p>Controle de Efetivo e Plantão</p></div>
            </div>
            <table><tr><td style="width:33%"><strong>DATA:</strong> ${p.data || ''}</td><td style="width:33%"><strong>TURNO:</strong> ${p.turno || ''}</td><td style="width:33%"><strong>TIME:</strong> ${p.time_equipe || ''}</td></tr></table>
            <div class="section-title">1 - EFETIVO E RECURSOS</div>
            <table style="margin-bottom: 5px;">
                <tr><td colspan="4" style="background:#f0f0f0;"><strong>Efetivo Total no Plantão:</strong> ${p.efetivo || ''}</td></tr>
                <tr><td style="width:25%"><strong>Trocas:</strong><br>${p.trocas_plantao || 'N/A'}</td><td style="width:25%"><strong>Hora Extra:</strong><br>${p.hora_extra || 'N/A'}</td><td style="width:25%"><strong>Folga Prog.:</strong><br>${p.folga_programada || 'N/A'}</td><td style="width:25%"><strong>Observações:</strong><br>${p.obs_efetivo || 'N/A'}</td></tr>
            </table>
            <table>
                <tr><td style="width:50%"><strong>Atividade Prev. 1:</strong> ${p.prev1 || 'N/A'}</td><td style="width:50%"><strong>Atividade Prev. 2:</strong> ${p.prev2 || 'N/A'}</td></tr>
                <tr><td><strong>Condutor 1:</strong> ${p.condutor1 || 'N/A'}</td><td><strong>Condutor 2:</strong> ${p.condutor2 || 'N/A'}</td></tr>
            </table>
            <div class="section-title">2 - RECADOS E ORIENTAÇÕES</div>
            <div class="info-box">${p.recados || ''}</div>
            <div class="section-title">3 - TREINAMENTOS AGENDADOS</div>
            <table>
                <tr><th style="width:20%">Data</th><th style="width:35%">Local</th><th style="width:15%">Horário</th><th style="width:30%">Matéria</th></tr>
                <tr><td>${p.treino_data || ''}</td><td>${p.treino_local || ''}</td><td>${p.treino_hora || ''}</td><td>${p.treino_materia || ''}</td></tr>
            </table>
            <div class="section-title">4 - INTERCORRÊNCIAS (NOTIFICADOS)</div>
            <div class="info-box" style="min-height: auto; padding: 10px;"><span style="margin-right: 25px; font-weight: bold;">${checkMauricio} Maurício Castelo</span><span style="font-weight: bold;">${checkJeferson} Jeferson Ferreira</span></div>
            <div class="section-title" style="background-color: #e8e8e8; border-color: #0a0a0a;">5 - AUTENTICAÇÃO ELETRÔNICA (PIN)</div>
            <div class="assinaturas">
                <div class="ass-box" style="border-left: 3px solid #d32f2f;"><h4 style="color: #d32f2f;">[ SERVIÇO PASSADO POR ]</h4><strong style="font-size: 13px;">${p.passou_nome || ''}</strong><span class="selo-texto">Autenticado com PIN em: ${p.data_hora_assinatura}</span></div>
                <div class="ass-box" style="border-left: 3px solid #0a0a0a;"><h4 style="color: #0a0a0a;">[ SERVIÇO ASSUMIDO POR ]</h4><strong style="font-size: 13px;">${p.recebeu_nome || ''}</strong><span class="selo-texto">Autenticado com PIN em: ${p.data_hora_assinatura}</span></div>
            </div>
            <div class="footer-pdf">Documento de validade administrativa assinado eletronicamente via Banco de Dados Seguro. Reg. ID: #${p.id} <br><strong>CYBERFIRE SYSTEM &copy; 2026</strong></div>
            <script> window.onload = function() { window.print(); } </script>
        </body>
        </html>
    `;
    const janelaPDF = window.open('', '_blank');
    if (janelaPDF) {
        janelaPDF.document.write(conteudoPDF);
        janelaPDF.document.close();
    }
}