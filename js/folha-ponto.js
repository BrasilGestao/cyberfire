// ==========================================
// GERADOR DE FOLHAS DE PONTO EM LOTE (COM DEBUG)
// ==========================================
let todosColaboradores = [];

const diasSemanaSiglas = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const mesesNomes = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
const mesesSiglas = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

document.addEventListener('DOMContentLoaded', async () => {
    try {
        const dataAtual = new Date();
        const ano = dataAtual.getFullYear();
        const mes = String(dataAtual.getMonth() + 1).padStart(2, '0');
        const campoMes = document.getElementById('mesAnoSelect');
        if (campoMes && !campoMes.value) {
            campoMes.value = `${ano}-${mes}`;
        }

        // Garante que os filtros iniciem em TODOS ao carregar
        const selColab = document.getElementById('filtroColaborador');
        if (selColab) selColab.value = 'TODOS';
        const selContrato = document.getElementById('filtroContrato');
        if (selContrato) selContrato.value = 'TODOS';
        const selEscala = document.getElementById('filtroEscala');
        if (selEscala) selEscala.value = 'TODAS';

        document.getElementById('mesAnoSelect')?.addEventListener('change', renderizarTodasFolhas);
        
        document.getElementById('filtroContrato')?.addEventListener('change', () => {
            const sColab = document.getElementById('filtroColaborador');
            if (sColab) sColab.value = 'TODOS';
            renderizarTodasFolhas();
        });

        document.getElementById('filtroEscala')?.addEventListener('change', () => {
            const sColab = document.getElementById('filtroColaborador');
            if (sColab) sColab.value = 'TODOS';
            renderizarTodasFolhas();
        });

        document.getElementById('filtroColaborador')?.addEventListener('change', renderizarTodasFolhas);

        await carregarDadosSupabase();
    } catch (err) {
        console.error("Erro crítico ao inicializar a página:", err);
        const statusEl = document.getElementById('statusCarregamento');
        if (statusEl) statusEl.textContent = 'Erro ao inicializar scripts. Verifique o console.';
    }
});

async function carregarDadosSupabase() {
    const statusEl = document.getElementById('statusCarregamento');
    if (statusEl) statusEl.textContent = 'Buscando colaboradores no banco de dados...';

    try {
        if (typeof clienteDB === 'undefined') {
            throw new Error('Conexão com o banco (clienteDB) não encontrada.');
        }

        let { data, error } = await clienteDB
            .from('usuarios')
            .select('*')
            .order('nome', { ascending: true });

        if (error || !data || data.length === 0) {
            const resAlt = await clienteDB
                .from('efetivo')
                .select('*')
                .order('nome', { ascending: true });
            if (!resAlt.error && resAlt.data) data = resAlt.data;
        }

        if (data && data.length > 0) {
            todosColaboradores = data;
            console.log("Colaboradores brutos vindos do Supabase:", todosColaboradores);
            popularSelectColaboradores(data);
            if (statusEl) {
                statusEl.innerHTML = `<strong style="color: #15803d;">${data.length} colaboradores carregados do banco com sucesso!</strong>`;
            }
            renderizarTodasFolhas();
        } else {
            if (statusEl) statusEl.textContent = 'Nenhum colaborador encontrado no banco de dados.';
        }
    } catch (err) {
        console.error('Erro ao conectar com o Supabase:', err);
        if (statusEl) statusEl.textContent = 'Erro ao carregar do banco. Verifique a conexão com o Supabase.';
    }
}

function popularSelectColaboradores(colaboradores) {
    const selectColab = document.getElementById('filtroColaborador');
    if (!selectColab) return;

    selectColab.innerHTML = '<option value="TODOS">Todos os Colaboradores (Lote)</option>';

    colaboradores.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `${c.nome || 'Sem Nome'} (${c.funcao || c.cargo || 'BOMBEIRO CIVIL'})`;
        selectColab.appendChild(opt);
    });
}

function renderizarTodasFolhas() {
    try {
        const container = document.getElementById('folhaContainerBatch');
        const campoMesAno = document.getElementById('mesAnoSelect');
        const filtroColabId = document.getElementById('filtroColaborador')?.value || 'TODOS';
        const filtroContrato = document.getElementById('filtroContrato')?.value || 'TODOS';
        const filtroEscala = document.getElementById('filtroEscala')?.value || 'TODAS';

        console.log("Filtros ativos -> Colab:", filtroColabId, "| Contrato:", filtroContrato, "| Escala:", filtroEscala);

        if (!container || !campoMesAno || !campoMesAno.value) return;

        container.innerHTML = '';

        const [ano, mes] = campoMesAno.value.split('-').map(Number);
        const totalDias = new Date(ano, mes, 0).getDate();
        const mesNome = mesesNomes[mes - 1];
        
        const dataInicio = `01/${mes.toString().padStart(2, '0')}/${ano}`;
        const dataFim = `${totalDias.toString().padStart(2, '0')}/${mes.toString().padStart(2, '0')}/${ano}`;
        const periodoFormatado = `${dataInicio} A ${dataFim}`;

        let listaFiltrada = todosColaboradores.filter(c => {
            // 1. Filtro por colaborador específico
            if (filtroColabId !== 'TODOS' && String(c.id) !== String(filtroColabId)) {
                return false;
            }

            // 2. Filtro por Contrato (se não for TODOS)
            if (filtroContrato !== 'TODOS') {
                const localColab = (c.local_servico || c.local || c.posto || '').trim().toUpperCase();
                if (!localColab.includes(filtroContrato.toUpperCase())) {
                    console.log(`Colaborador ${c.nome} filtrado fora por contrato (Local dele: '${localColab}' vs Filtro: '${filtroContrato}')`);
                    return false;
                }
            }

            // 3. Filtro por Escala (se não for TODAS)
            if (filtroEscala !== 'TODAS') {
                const escColab = (c.escala || '').trim().toUpperCase();
                if (!escColab.includes(filtroEscala.toUpperCase())) {
                    console.log(`Colaborador ${c.nome} filtrado fora por escala (Escala dele: '${escColab}' vs Filtro: '${filtroEscala}')`);
                    return false;
                }
            }

            return true;
        });

        console.log("Total após filtragem:", listaFiltrada.length);

        if (listaFiltrada.length === 0) {
            container.innerHTML = '<div style="text-align:center; padding: 40px; font-weight: bold; color: #666; background: #fff; border-radius: 8px; width: 100%;">Nenhum colaborador encontrado para os filtros selecionados.</div>';
            document.title = 'Folha_de_Ponto_Vazia';
            return;
        }

        if (filtroColabId !== 'TODOS') {
            const colabSelecionado = listaFiltrada[0];
            const nomeLimpo = (colabSelecionado.nome || 'colaborador').replace(/[^a-zA-Z0-9 ]/g, '').trim();
            document.title = `${nomeLimpo} - ${mesNome} ${ano}`;
        } else if (filtroContrato !== 'TODOS') {
            document.title = `Geral - Contrato ${filtroContrato} - ${mesNome} ${ano}`;
        } else {
            document.title = `Geral - Todos os Contratos - ${mesNome} ${ano}`;
        }

        listaFiltrada.forEach(colab => {
            const divFolha = construirElementoFolha(colab, ano, mes, totalDias, mesNome, periodoFormatado);
            container.appendChild(divFolha);
        });
    } catch (err) {
        console.error("Erro ao renderizar folhas:", err);
    }
}

function construirElementoFolha(colab, ano, mes, totalDias, mesNome, periodoFormatado) {
    const div = document.createElement('div');
    div.className = 'folha-a4';

    const nome = colab.nome || colab.nome_completo || 'NÃO INFORMADO';
    const matricula = colab.matricula || colab.id || '-';
    const funcao = colab.funcao || colab.cargo || 'BOMBEIRO CIVIL';
    const empregador = 'BRASIL GESTÃO';
    const cnpj = '07.027.341/0001-08';
    const endereco = 'RUA LINHARES 201-TERRA VERMELHA-VILA VELHA CEP 29127-206';
    
    const localServico = colab.local_servico || colab.local || colab.posto || 'SHOPPING MONTSERRAT/ES';
    const horarioTrabalho = colab.horario || colab.horario_trabalho || '07:00 AS 19:00/19:00 AS 07:00';

    const escalaRaw = (colab.escala || '12 X 36').toUpperCase();
    const jornadaTexto = escalaRaw.includes('12') ? '180:00' : (escalaRaw.includes('ADM') ? '220:00' : '180:00');

    let linhasHtml = '';

    for (let dia = 1; dia <= totalDias; dia++) {
        const dataObj = new Date(ano, mes - 1, dia);
        const diaSemanaNum = dataObj.getDay();
        const diaSemanaSigla = diasSemanaSiglas[diaSemanaNum];
        const diaFmt = dia.toString().padStart(2, '0');
        const mesSiglaLower = mesesSiglas[mes - 1];

        linhasHtml += `
            <tr>
                <td style="font-weight: bold; background: #fff; text-align: center; font-size: 8px; padding: 1px; border: 1px solid #000;">
                    ${diaFmt}/${mesSiglaLower} <br><span>${diaSemanaSigla}</span>
                </td>
                <td style="border: 1px solid #000;"></td>
                <td style="border: 1px solid #000;"></td>
                <td style="border: 1px solid #000;"></td>
                <td style="border: 1px solid #000;"></td>
                <td style="border: 1px solid #000;"></td>
                <td style="border: 1px solid #000;"></td>
                <td style="border: 1px solid #000;"></td>
                <td style="border: 1px solid #000;"></td>
            </tr>
        `;
    }

    div.innerHTML = `
        <div style="font-size: 11px; font-weight: bold; text-align: center; margin-bottom: 2px; font-family: Arial, sans-serif;">
            CONTROLE DA FREQÜÊNCIA DIÁRIA DE EMPREGADOS
        </div>
        <div style="font-size: 9px; font-weight: bold; text-align: center; margin-bottom: 4px;">
            Brasil Gestão
        </div>

        <table class="tabela-cabecalho" style="width:100%; border-collapse: collapse; font-size: 8.5px; margin-bottom: 3px;">
            <tr>
                <td colspan="4" style="border: 1px solid #000; padding: 2px;"><strong>LOCAL DA PRESTAÇÃO DE SERVIÇO:</strong> ${localServico}</td>
            </tr>
            <tr>
                <td colspan="2" style="border: 1px solid #000; padding: 2px;"><strong>EMPREGADOR:</strong> ${empregador}</td>
                <td colspan="2" style="border: 1px solid #000; padding: 2px;"><strong>CNPJ:</strong> ${cnpj}</td>
            </tr>
            <tr>
                <td colspan="4" style="border: 1px solid #000; padding: 2px;"><strong>ENDEREÇO:</strong> ${endereco}</td>
            </tr>
            <tr>
                <td colspan="3" style="border: 1px solid #000; padding: 2px;"><strong>NOME DO EMPREGADO:</strong> ${nome}</td>
                <td style="border: 1px solid #000; padding: 2px;"><strong>MATRICULA:</strong> ${matricula}</td>
            </tr>
            <tr>
                <td colspan="2" style="border: 1px solid #000; padding: 2px;"><strong>FUNÇÃO:</strong> ${funcao}</td>
                <td colspan="2" style="border: 1px solid #000; padding: 2px;"><strong>JORNADA DE TRABALHO:</strong> ${jornadaTexto} | <strong>ESCALA:</strong> ${escalaRaw}</td>
            </tr>
            <tr>
                <td style="border: 1px solid #000; padding: 2px;"><strong>HORARIO DE TRABALHO:</strong> ${horarioTrabalho}</td>
                <td style="border: 1px solid #000; padding: 2px; text-transform: uppercase;"><strong>MÊS:</strong> ${mesNome}</td>
                <td style="border: 1px solid #000; padding: 2px;"><strong>ANO:</strong> ${ano}</td>
                <td style="border: 1px solid #000; padding: 2px;"><strong>PERIODO:</strong> ${periodoFormatado}</td>
            </tr>
        </table>

        <table class="tabela-ponto" style="width:100%; border-collapse: collapse; font-size: 8px;">
            <thead>
                <tr>
                    <th rowspan="2" style="border: 1px solid #000; width: 10%; background: #eaeaea; text-align: center; vertical-align: middle;">DIAS</th>
                    <th rowspan="2" style="border: 1px solid #000; width: 14%; background: #eaeaea; text-align: center; vertical-align: middle;">HORA DE ENTRADA<br>NO PLANTÃO</th>
                    <th colspan="4" style="border: 1px solid #000; width: 32%; background: #eaeaea; text-align: center;">REFEIÇÃO</th>
                    <th rowspan="2" style="border: 1px solid #000; width: 14%; background: #eaeaea; text-align: center; vertical-align: middle;">HORA DE SAÍDA DO<br>PLANTÃO</th>
                    <th rowspan="2" style="border: 1px solid #000; width: 10%; background: #eaeaea; text-align: center; vertical-align: middle;">TOTAL DE<br>HORAS</th>
                    <th rowspan="2" style="border: 1px solid #000; width: 20%; background: #eaeaea; text-align: center; vertical-align: middle;">SERVIÇO EXTRAORDINÁRIO / TOTAL EXTRAS</th>
                </tr>
                <tr>
                    <th style="border: 1px solid #000; background: #eaeaea; text-align: center;">Saida</th>
                    <th style="border: 1px solid #000; background: #eaeaea; text-align: center;">AS</th>
                    <th style="border: 1px solid #000; background: #eaeaea; text-align: center;">DE</th>
                    <th style="border: 1px solid #000; background: #eaeaea; text-align: center;">Entrada</th>
                </tr>
            </thead>
            <tbody>
                ${linhasHtml}
            </tbody>
            <tfoot>
                <tr>
                    <td colspan="7" style="border: 1px solid #000; text-align: right; font-weight: bold; padding: 2px;">TOTAL DE HORAS TRABALHADAS</td>
                    <td colspan="2" style="border: 1px solid #000;"></td>
                </tr>
            </tfoot>
        </table>

        <div style="border: 1px solid #000; border-top: none; padding: 2px; font-size: 8.5px; min-height: 12px;">
            <strong>OBS:</strong>
        </div>

        <div style="display: flex; justify-content: space-between; margin-top: 15px; padding: 0 30px; font-size: 9px;">
            <div style="text-align: center; width: 40%; border-top: 1px solid #000; padding-top: 2px; font-weight: bold;">
                ASSINATURA DO EMPREGADO:
            </div>
            <div style="text-align: center; width: 40%; border-top: 1px solid #000; padding-top: 2px; font-weight: bold;">
                EMPREGADOR
            </div>
        </div>
    `;

    return div;
}