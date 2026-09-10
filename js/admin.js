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

// Efeito visual dos botões de Upload de Foto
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
        const arquivoFoto = document.getElementById('cadFoto').files[0];

        if (!nome || !cpfLimpo || !senha || !pin) { alertaSistema('warning', 'Atenção', 'Preencha Nome, CPF, Senha e PIN.'); return; }
        if (pin.length !== 6) { alertaSistema('warning', 'Atenção', 'O PIN deve ter 6 números.'); return; }

        btnCadastrarUsuario.textContent = "Salvando..."; btnCadastrarUsuario.disabled = true;

        let fotoBase64 = null;
        if (arquivoFoto) {
            try { fotoBase64 = await fileToBase64(arquivoFoto); } 
            catch (err) { alertaSistema('error', 'Erro na Imagem', 'Erro ao ler a imagem selecionada.'); btnCadastrarUsuario.textContent = "Cadastrar Usuário"; btnCadastrarUsuario.disabled = false; return; }
        }

        const novoUsuario = { nome, cpf: cpfLimpo, perfil, matricula, senha, pin, foto: fotoBase64 };
        const { error } = await clienteDB.from('usuarios').insert([novoUsuario]); 

        if (error) alertaSistema('error', 'Falha no Cadastro', error.code === '23505' ? 'Este CPF já está cadastrado no sistema.' : 'Erro: ' + error.message);
        else { 
            alertaSistema('success', 'Cadastro Realizado', 'Novo bombeiro cadastrado com sucesso!'); 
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

    listaUsuarios.innerHTML = '<tr><td colspan="5" style="text-align: center;">Buscando banco de dados...</td></tr>';
    const { data, error } = await clienteDB.from('usuarios').select('*').order('nome', { ascending: true }); 

    if (error) { listaUsuarios.innerHTML = '<tr><td colspan="5">Erro ao carregar.</td></tr>'; return; }

    listaUsuarios.innerHTML = '';
    data.forEach(user => {
        let cpfVisivel = user.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
        const tr = document.createElement('tr');
        
        tr.innerHTML = `
            <td><strong>${user.nome}</strong></td>
            <td>${cpfVisivel}</td>
            <td>${user.matricula || 'N/A'}</td>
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
    if(confirm("Tem certeza que deseja EXCLUIR este bombeiro permanentemente?")) {
        const { error } = await clienteDB.from('usuarios').delete().eq('id', id);
        if(!error) { alertaSistema('success', 'Excluído!', 'O usuário foi removido permanentemente.'); carregarUsuarios(); }
    }
}

// ==========================================
// EDIÇÃO DE USUÁRIO (MODAL)
// ==========================================
const modalEdicao = document.getElementById('modalEdicao');

window.fecharModalEdicao = function() {
    modalEdicao.classList.add('escondido');
    document.getElementById('formEditarUsuario').reset();
    document.getElementById('nomeArquivoEditFoto').textContent = "Escolher nova imagem...";
}

window.abrirModalEdicao = async function(id) {
    const { data: user, error } = await clienteDB.from('usuarios').select('*').eq('id', id).single();
    
    if (error) { alertaSistema('error', 'Erro na Busca', 'Não foi possível carregar os dados deste usuário.'); return; }

    document.getElementById('editId').value = user.id;
    document.getElementById('editNome').value = user.nome;
    document.getElementById('editCpf').value = user.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    document.getElementById('editPerfil').value = user.perfil;
    document.getElementById('editMatricula').value = user.matricula || '';
    document.getElementById('editSenha').value = user.senha;
    document.getElementById('editPin').value = user.pin;

    modalEdicao.classList.remove('escondido');
}

// Salvar a edição no Banco de Dados
const btnSalvarEdicao = document.getElementById('btnSalvarEdicao');
if (btnSalvarEdicao) {
    btnSalvarEdicao.addEventListener('click', async function() {
        const id = document.getElementById('editId').value;
        const nome = document.getElementById('editNome').value;
        const cpfLimpo = document.getElementById('editCpf').value.replace(/\D/g, ''); 
        const perfil = document.getElementById('editPerfil').value;
        const matricula = document.getElementById('editMatricula').value;
        const senha = document.getElementById('editSenha').value;
        const pin = document.getElementById('editPin').value;
        const arquivoFoto = document.getElementById('editFoto').files[0];

        if (!nome || !cpfLimpo || !senha || !pin) { alertaSistema('warning', 'Atenção', 'Preencha Nome, CPF, Senha e PIN.'); return; }
        if (pin.length !== 6) { alertaSistema('warning', 'Atenção', 'O PIN deve ter 6 números.'); return; }

        btnSalvarEdicao.textContent = "Atualizando..."; btnSalvarEdicao.disabled = true;

        let dadosAtualizados = { nome, cpf: cpfLimpo, perfil, matricula, senha, pin };

        if (arquivoFoto) {
            try { 
                dadosAtualizados.foto = await fileToBase64(arquivoFoto); 
            } catch (err) { 
                alertaSistema('error', 'Erro na Imagem', 'Não foi possível ler a nova imagem.'); 
                btnSalvarEdicao.textContent = "Salvar Alterações"; btnSalvarEdicao.disabled = false; 
                return; 
            }
        }

        const { error } = await clienteDB.from('usuarios').update(dadosAtualizados).eq('id', id);

        if (error) {
            alertaSistema('error', 'Falha na Atualização', 'Erro ao atualizar: ' + error.message);
        } else {
            alertaSistema('success', 'Atualizado!', 'Os dados do bombeiro foram atualizados com sucesso.');
            fecharModalEdicao();
            carregarUsuarios(); 
        }

        btnSalvarEdicao.textContent = "Salvar Alterações"; btnSalvarEdicao.disabled = false;
    });
}

carregarUsuarios();