// ==========================================
// MÁSCARAS E CONVERSORES DE ARQUIVO
// ==========================================
function aplicarMascaraCpf(e) {
    let value = e.target.value.replace(/\D/g, ''); 
    if (value.length > 11) value = value.slice(0, 11);
    value = value.replace(/(\d{3})(\d)/, '$1.$2');
    value = value.replace(/(\d{3})(\d)/, '$1.$2');
    value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    e.target.value = value;
}

const inputCadCpf = document.getElementById('cadCpf');
if(inputCadCpf) inputCadCpf.addEventListener('input', aplicarMascaraCpf);

const inputEditCpf = document.getElementById('editCpf');
if(inputEditCpf) inputEditCpf.addEventListener('input', aplicarMascaraCpf);

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

function configurarBotaoUpload(inputId, textoId) {
    const input = document.getElementById(inputId);
    const texto = document.getElementById(textoId);
    if (input && texto) {
        input.addEventListener('change', function() {
            if (this.files && this.files.length > 0) {
                texto.textContent = this.files[0].name;
                texto.style.color = "#d32f2f";
                texto.style.fontWeight = "bold";
            } else {
                texto.textContent = "Escolher imagem...";
                texto.style.color = "#555";
                texto.style.fontWeight = "500";
            }
        });
    }
}
configurarBotaoUpload('cadFoto', 'nomeArquivoFoto');
configurarBotaoUpload('editFoto', 'nomeArquivoEditFoto');

// ==========================================
// CADASTRAR NOVO USUÁRIO
// ==========================================
const btnCadastrarUsuario = document.querySelector('#formNovoUsuario .btn-salvar');
if (btnCadastrarUsuario) {
    btnCadastrarUsuario.addEventListener('click', async function() {
        const nome = document.getElementById('cadNome').value;
        const cpfLimpo = document.getElementById('cadCpf').value.replace(/\D/g, ''); 
        const perfil = document.getElementById('cadPerfil').value;
        const matricula = document.getElementById('cadMatricula').value;
        const senha = document.getElementById('cadSenha').value;
        const pin = document.getElementById('cadPin').value;
        
        const local_servico = document.getElementById('cadLocal').value;
        const escala = document.getElementById('cadEscala').value;
        const horario = document.getElementById('cadHorario').value;
        const funcao = document.getElementById('cadFuncao').value;

        const arquivoFoto = document.getElementById('cadFoto').files[0];

        if (!nome || !cpfLimpo || !senha || !pin) { alertaSistema('warning', 'Atenção', 'Preencha Nome, CPF, Senha e PIN.'); return; }
        if (pin.length !== 6) { alertaSistema('warning', 'Atenção', 'O PIN deve ter 6 números.'); return; }

        btnCadastrarUsuario.textContent = "A guardar..."; btnCadastrarUsuario.disabled = true;

        let fotoBase64 = null;
        if (arquivoFoto) {
            try { fotoBase64 = await fileToBase64(arquivoFoto); } 
            catch (err) { alertaSistema('error', 'Erro na Imagem', 'Erro ao ler a imagem selecionada.'); btnCadastrarUsuario.textContent = "Cadastrar Usuário"; btnCadastrarUsuario.disabled = false; return; }
        }

        const novoUsuario = { 
            nome, 
            cpf: cpfLimpo, 
            perfil, 
            matricula, 
            senha, 
            pin, 
            local_servico, 
            escala, 
            horario, 
            funcao, 
            foto: fotoBase64 
        };

        const { error } = await clienteDB.from('usuarios').insert([novoUsuario]); 

        if (error) alertaSistema('error', 'Falha no Cadastro', error.code === '23505' ? 'Este CPF já está cadastrado no sistema.' : 'Erro: ' + error.message);
        else { 
            alertaSistema('success', 'Cadastro Realizado', 'Novo colaborador cadastrado com sucesso!'); 
            document.getElementById('formNovoUsuario').reset(); 
            document.getElementById('nomeArquivoFoto').textContent = "Escolher imagem...";
            carregarUsuarios(); 
        }
        btnCadastrarUsuario.textContent = "Cadastrar Usuário"; btnCadastrarUsuario.disabled = false;
    });
}

// ==========================================
// LISTAR E EXCLUIR USUÁRIOS
// ==========================================
async function carregarUsuarios() {
    const listaUsuarios = document.getElementById('listaUsuarios');
    if (!listaUsuarios) return;

    listaUsuarios.innerHTML = '<tr><td colspan="5" style="text-align: center;">A procurar na base de dados...</td></tr>';
    const { data, error } = await clienteDB.from('usuarios').select('*').order('nome', { ascending: true }); 

    if (error) { listaUsuarios.innerHTML = '<tr><td colspan="5">Erro ao carregar.</td></tr>'; return; }

    listaUsuarios.innerHTML = '';
    data.forEach(user => {
        let cpfVisivel = user.cpf ? user.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : '';
        const funcaoExibida = user.funcao || 'BOMBEIRO CIVIL';
        const tr = document.createElement('tr');
        
        tr.innerHTML = `
            <td>
                <strong>${user.nome}</strong><br>
                <small style="color: #666;">${funcaoExibida} | Mat: ${user.matricula || 'N/A'}</small>
            </td>
            <td>
                <strong>${user.local_servico || 'Não definido'}</strong><br>
                <small style="color: #888;">CPF: ${cpfVisivel}</small>
            </td>
            <td>
                <span style="background: #e5e7eb; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: bold;">${user.escala || '12X36'}</span><br>
                <small style="color: #555;">${user.horario || ''}</small>
            </td>
            <td><span style="background-color: ${user.perfil === 'admin' ? '#d32f2f' : '#0a0a0a'}; color: white; padding: 3px 8px; border-radius: 4px; font-size: 11px;">${user.perfil.toUpperCase()}</span></td>
            <td>
                <div style="display: flex; gap: 8px;">
                    <button onclick="abrirModalEdicao(${user.id})" style="background: transparent; color: #0a0a0a; border: 1px solid #0a0a0a; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: bold;">Editar</button>
                    <button onclick="excluirUsuario(${user.id})" style="background: transparent; color: #d32f2f; border: 1px solid #d32f2f; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: bold;">Excluir</button>
                </div>
            </td>
        `;
        listaUsuarios.appendChild(tr);
    });
}

window.excluirUsuario = async function(id) {
    if(confirm("Tem a certeza que deseja EXCLUIR este colaborador permanentemente?")) {
        const { error } = await clienteDB.from('usuarios').delete().eq('id', id);
        if(!error) { alertaSistema('success', 'Excluído!', 'O utilizador foi removido permanentemente.'); carregarUsuarios(); }
    }
}

// ==========================================
// EDIÇÃO DE UTILIZADOR (MODAL) - COM DEBUG
// ==========================================
const modalEdicao = document.getElementById('modalEdicao');

window.fecharModalEdicao = function() {
    modalEdicao.classList.add('escondido');
    document.getElementById('formEditarUsuario').reset();
    document.getElementById('nomeArquivoEditFoto').textContent = "Escolher nova imagem...";
}

window.abrirModalEdicao = async function(id) {
    console.log("A abrir modal para o ID:", id);
    const { data: user, error } = await clienteDB.from('usuarios').select('*').eq('id', id).single();
    
    if (error) { 
        console.error("Erro ao buscar utilizador:", error);
        alertaSistema('error', 'Erro na Busca', 'Não foi possível carregar os dados deste utilizador.'); 
        return; 
    }

    document.getElementById('editId').value = user.id;
    document.getElementById('editNome').value = user.nome;
    document.getElementById('editCpf').value = user.cpf ? user.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : '';
    document.getElementById('editPerfil').value = user.perfil;
    document.getElementById('editMatricula').value = user.matricula || '';
    document.getElementById('editSenha').value = user.senha;
    document.getElementById('editPin').value = user.pin;
    
    if (user.local_servico) document.getElementById('editLocal').value = user.local_servico;
    if (user.escala) document.getElementById('editEscala').value = user.escala;
    if (user.horario) document.getElementById('editHorario').value = user.horario;
    
    // Seleciona corretamente a função no select do modal
    const funcaoAtual = user.funcao || 'BOMBEIRO CIVIL';
    const selectEditFuncao = document.getElementById('editFuncao');
    if (selectEditFuncao) {
        selectEditFuncao.value = funcaoAtual;
        console.log("Função carregada no select do modal:", funcaoAtual);
    } else {
        console.error("ERRO: Elemento 'editFuncao' não foi encontrado no HTML do modal!");
    }

    modalEdicao.classList.remove('escondido');
}

const btnSalvarEdicao = document.getElementById('btnSalvarEdicao');
if (btnSalvarEdicao) {
    console.log("Sucesso: Botão 'btnSalvarEdicao' detetado no carregamento da página.");
    
    btnSalvarEdicao.addEventListener('click', async function(e) {
        e.preventDefault(); // Evita qualquer comportamento padrão de formulário
        console.log("CLIQUE DETETADO no botão Salvar Alterações!");

        const id = document.getElementById('editId').value;
        const nome = document.getElementById('editNome').value;
        const cpfLimpo = document.getElementById('editCpf').value.replace(/\D/g, ''); 
        const perfil = document.getElementById('editPerfil').value;
        const matricula = document.getElementById('editMatricula').value;
        const senha = document.getElementById('editSenha').value;
        const pin = document.getElementById('editPin').value;

        const local_servico = document.getElementById('editLocal').value;
        const escala = document.getElementById('editEscala').value;
        const horario = document.getElementById('editHorario').value;
        
        const selectFuncaoEl = document.getElementById('editFuncao');
        const funcao = selectFuncaoEl ? selectFuncaoEl.value : 'BOMBEIRO CIVIL';
        console.log("Valor capturado no select 'editFuncao' na hora de salvar:", funcao);

        const arquivoFoto = document.getElementById('editFoto').files[0];

        if (!nome || !cpfLimpo || !senha || !pin) { 
            alertaSistema('warning', 'Atenção', 'Preencha Nome, CPF, Senha e PIN.'); 
            return; 
        }
        if (pin.length !== 6) { 
            alertaSistema('warning', 'Atenção', 'O PIN deve ter 6 números.'); 
            return; 
        }

        btnSalvarEdicao.textContent = "A atualizar..."; 
        btnSalvarEdicao.disabled = true;

        let dadosAtualizados = { 
            nome, 
            cpf: cpfLimpo, 
            perfil, 
            matricula, 
            senha, 
            pin, 
            local_servico, 
            escala, 
            horario, 
            funcao: funcao
        };

        console.log("Objeto pronto para enviar ao Supabase:", dadosAtualizados);

        if (arquivoFoto) {
            try { 
                dadosAtualizados.foto = await fileToBase64(arquivoFoto); 
            } catch (err) { 
                console.error("Erro ao ler imagem:", err);
                alertaSistema('error', 'Erro na Imagem', 'Não foi possível ler a nova imagem.'); 
                btnSalvarEdicao.textContent = "Salvar Alterações"; 
                btnSalvarEdicao.disabled = false; 
                return; 
            }
        }

        const { error } = await clienteDB.from('usuarios').update(dadosAtualizados).eq('id', id);

        if (error) {
            console.error("Erro retornado pelo Supabase:", error);
            alertaSistema('error', 'Falha na Atualização', 'Erro ao atualizar: ' + error.message);
        } else {
            console.log("Atualização realizada com sucesso no banco!");
            alertaSistema('success', 'Atualizado!', 'Os dados do colaborador foram atualizados com sucesso.');
            fecharModalEdicao();
            carregarUsuarios(); 
        }

        btnSalvarEdicao.textContent = "Salvar Alterações"; 
        btnSalvarEdicao.disabled = false;
    });
} else {
    console.error("ERRO CRÍTICO: O botão com id 'btnSalvarEdicao' NÃO FOI ENCONTRADO no DOM ao carregar a página!");
}

carregarUsuarios();