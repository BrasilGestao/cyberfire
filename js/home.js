// ==========================================
// LÓGICA DO DASHBOARD (PAINEL DE COMANDO)
// ==========================================

async function carregarDashboard() {
    // 1. Atualiza o Nome do Usuário Logado no topo da tela
    const dashNome = document.getElementById('nomeUsuario');
    if (dashNome) {
        const nomeCompleto = localStorage.getItem('usuarioNome') || 'Bombeiro';
        dashNome.textContent = nomeCompleto.split(' ')[0]; // Pega só o primeiro nome
    }

    // 2. Busca todos os Plantões e Atividades simultaneamente para ser mais rápido
    const [resPlantoes, resAtividades] = await Promise.all([
        clienteDB.from('plantoes').select('*').order('id', { ascending: false }),
        clienteDB.from('atividades').select('id')
    ]);

    // 3. Atualiza os Cards de Estatísticas
    if (!resPlantoes.error) {
        document.getElementById('totalPlantoesDash').textContent = resPlantoes.data.length;
        
        document.getElementById('ultimoTurnoDash').textContent = 
            resPlantoes.data.length > 0 ? resPlantoes.data[0].turno : 'Nenhum';

        // 4. Preenche o Mural de Comunicação com os recados do último plantão
        const elMural = document.getElementById('muralRecado');
        const elMuralData = document.getElementById('muralData');

        if (resPlantoes.data.length > 0) {
            const ultimoPlantao = resPlantoes.data[0];
            
            // Verifica se quem passou o plantão escreveu algum recado
            if (ultimoPlantao.recados && ultimoPlantao.recados.trim() !== '') {
                elMural.innerHTML = `"${ultimoPlantao.recados.replace(/\n/g, '<br>')}"`;
                elMuralData.innerHTML = `<span style="color:#d32f2f;">●</span> Fonte: Plantão de ${ultimoPlantao.data} (Time ${ultimoPlantao.time_equipe})`;
            } else {
                elMural.textContent = "Nenhum comunicado ou orientação registrada no último plantão.";
                elMuralData.textContent = "Equipe sem alterações.";
            }
        } else {
            elMural.textContent = "O sistema ainda não possui registros de plantão.";
            elMuralData.textContent = "";
        }
    }

    if (!resAtividades.error) {
        document.getElementById('totalAtividadesDash').textContent = resAtividades.data.length;
    }
}

// Inicia a busca assim que a tela abre
carregarDashboard();