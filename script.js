document.addEventListener('DOMContentLoaded', () => {
    // Referências DOM
    const loadingScreen = document.getElementById('loading-screen');
    const appContainer = document.getElementById('app-container');
    const form = document.getElementById('data-form');
    const qrContainer = document.getElementById('qrcode');
    const qrResult = document.getElementById('qr-result');
    
    // Elementos de Detalhes do Resultado
    const resCpf = document.getElementById('res-cpf');
    const resCodigo = document.getElementById('res-codigo');

    const historyList = document.getElementById('history-list');
    const clearHistoryBtn = document.getElementById('clear-history');
    const registerCard = document.getElementById('register-card');
    const newRegisterBtn = document.getElementById('new-register-btn');
    const historyCard = document.querySelector('.history-card');

    let notifyInterval = null;

    function showToast(title, message) {
        const container = document.getElementById('notification-container');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `
            <span class="toast-badge"></span>
            <div>
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
        `;
        container.appendChild(toast);
        setTimeout(() => {
            if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
        }, 3400);
    }

    function startNotifications() {
        stopNotifications();
        showToast('Processando', 'Aguarde, seu envio está em processamento.');
        notifyInterval = setInterval(() => {
            showToast('Processando', 'Aguarde, seu envio está em processamento.');
        }, 37000);
    }

    function stopNotifications() {
        if (notifyInterval) {
            clearInterval(notifyInterval);
            notifyInterval = null;
        }
    }

    function showResult(item) {
        qrResult.classList.remove('hidden');
        registerCard.classList.add('hidden');
        historyCard.classList.add('hidden');

        const cpfValue = item.cpf || item.nome || '';
        resCpf.textContent = cpfValue;
        resCodigo.textContent = item.codigo;

        qrContainer.innerHTML = '';
        const qrString = JSON.stringify({
            p: cpfValue,
            c: item.codigo
        });
        new QRCode(qrContainer, {
            text: qrString,
            width: 200,
            height: 200,
            colorDark : "#000000",
            colorLight : "#ffffff",
            correctLevel : QRCode.CorrectLevel.H
        });

        qrResult.scrollIntoView({ behavior: 'smooth' });
        startNotifications();
    }

    function showSavedIfAny() {
        const history = JSON.parse(localStorage.getItem('rastreioHistory')) || [];
        if (history.length > 0) {
            showResult(history[0]);
        }
    }

    // 1. Tela de Carregamento (3 segundos)
    setTimeout(() => {
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
            loadingScreen.style.display = 'none';
            appContainer.style.display = 'block';
            showSavedIfAny();
        }, 500); // Aguarda a transição de opacidade terminar
    }, 3000);

    // Carregar histórico ao iniciar
    loadHistory();

    // 2. Manipulação do Formulário
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const cpf = document.getElementById('cpf').value.trim();
        const codigo = document.getElementById('codigo').value.trim();

        // Dados combinados
        const dados = {
            id: Date.now(),
            cpf,
            codigo,
            dataHora: new Date().toLocaleString('pt-BR')
        };

        // Gerar string para o QR Code (JSON)
        const qrString = JSON.stringify({
            p: cpf,
            c: codigo
        });

        // 3. Gerar QR Code e Salvar
        try {
            // Salvar Dados PRIMEIRO
            saveData(dados);
            showResult(dados);
        } catch (e) {
            console.error(e);
            alert('Ocorreu um erro ao gerar o registro: ' + e.message);
            // Reverter UI em caso de erro
            qrResult.classList.add('hidden');
            registerCard.classList.remove('hidden');
            historyCard.classList.remove('hidden');
        }
    });

    // Botão de Novo Cadastro
    newRegisterBtn.addEventListener('click', () => {
        stopNotifications();
        form.reset();
        qrContainer.innerHTML = '';
        qrResult.classList.add('hidden');
        registerCard.classList.remove('hidden');
        historyCard.classList.remove('hidden');
        
        // Remove estilos inline que possam ter sido adicionados anteriormente
        registerCard.style.display = '';
        historyCard.style.display = '';
    });

    // Funções de Armazenamento
    function saveData(item) {
        let history = JSON.parse(localStorage.getItem('rastreioHistory')) || [];
        history.unshift(item); // Adiciona no início
        localStorage.setItem('rastreioHistory', JSON.stringify(history));
        renderHistory();
    }

    function loadHistory() {
        renderHistory();
    }

    function renderHistory() {
        let history = JSON.parse(localStorage.getItem('rastreioHistory')) || [];
        historyList.innerHTML = '';

        if (history.length === 0) {
            historyList.innerHTML = '<li style="padding:10px; text-align:center; color:#9ca3af;">Nenhum registro salvo ainda.</li>';
            return;
        }

        history.forEach(item => {
            const li = document.createElement('li');
            li.className = 'history-item';
            const cpfValue = item.cpf || item.nome || '';
            li.innerHTML = `
                <div class="history-info">
                    <strong>${item.codigo}</strong>
                    <span>${cpfValue}</span>
                </div>
                <div style="font-size: 0.75rem; color: #9ca3af;">
                    ${item.dataHora.split(' ')[0]}
                </div>
            `;
            // Re-clicar no histórico poderia regenerar o QR Code (feature extra)
            li.addEventListener('click', () => {
                 document.getElementById('cpf').value = cpfValue;
                 document.getElementById('codigo').value = item.codigo;
                 qrResult.classList.add('hidden'); // Esconde o anterior até gerar novo
                 window.scrollTo({ top: 0, behavior: 'smooth' });
            });
            historyList.appendChild(li);
        });
    }

    // Limpar histórico
    clearHistoryBtn.addEventListener('click', () => {
        if(confirm('Tem certeza que deseja limpar todo o histórico?')) {
            localStorage.removeItem('rastreioHistory');
            renderHistory();
        }
    });
});
