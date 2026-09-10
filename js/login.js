// ==========================================
// MÁSCARA AUTOMÁTICA DE CPF
// ==========================================
const inputCpf = document.getElementById('cpf');
if (inputCpf) {
    inputCpf.addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, ''); 
        if (value.length > 11) value = value.slice(0, 11);
        value = value.replace(/(\d{3})(\d)/, '$1.$2');
        value = value.replace(/(\d{3})(\d)/, '$1.$2');
        value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        e.target.value = value;
    });
}

// ==========================================
// LÓGICA DE AUTENTICAÇÃO (LOGIN)
// ==========================================
const formLogin = document.getElementById('formLogin');
if (formLogin) {
    formLogin.addEventListener('submit', async function(event) {
        event.preventDefault(); 

        const cpfDigitado = document.getElementById('cpf').value.replace(/\D/g, ''); 
        const senhaDigitada = document.getElementById('senha').value;
        const btnEntrar = document.getElementById('btnEntrar');
        const mensagemErro = document.getElementById('mensagemErro'); // Podemos até ignorar ele agora

        // Trava o botão
        btnEntrar.textContent = "Autenticando...";
        btnEntrar.disabled = true;

        try {
            const { data, error } = await clienteDB
                .from('usuarios')
                .select('*')
                .eq('cpf', cpfDigitado)
                .eq('senha', senhaDigitada);

            if (error || data.length === 0) {
                // AQUI ESTÁ A MÁGICA: Alerta premium de erro!
                alertaSistema('error', 'Acesso Negado', 'O CPF ou a Senha estão incorretos.');
                
                btnEntrar.textContent = "Autenticar e Entrar";
                btnEntrar.disabled = false;
            } else {
                // Sucesso no Login!
                const usuarioLogado = data[0];
                localStorage.setItem('usuarioNome', usuarioLogado.nome);
                localStorage.setItem('usuarioPerfil', usuarioLogado.perfil);
                
                btnEntrar.style.backgroundColor = "#2e7d32"; 
                btnEntrar.textContent = "Acesso Liberado";
                window.location.href = 'home.html';
            }
        } catch (err) {
            // AQUI ESTÁ A MÁGICA: Alerta premium de falha de conexão!
            alertaSistema('warning', 'Sem Conexão', 'Erro ao conectar no banco de dados. Verifique sua internet.');
            
            btnEntrar.textContent = "Autenticar e Entrar";
            btnEntrar.disabled = false;
        }
    });
}