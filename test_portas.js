const net = require('net');

const host = 'email-ssl.com.br';
const portas = [465, 587, 25, 2525];

console.log(`--- Testando Conexão com ${host} ---`);

portas.forEach(port => {
    const socket = new net.Socket();
    const start = Date.now();

    socket.setTimeout(5000);

    socket.on('connect', () => {
        console.log(`✅ PORTA ${port}: ABERTA (Tempo: ${Date.now() - start}ms)`);
        socket.destroy();
    });

    socket.on('timeout', () => {
        console.log(`❌ PORTA ${port}: TIMEOUT (Bloqueada pela rede/firewall)`);
        socket.destroy();
    });

    socket.on('error', (err) => {
        console.log(`❌ PORTA ${port}: ERRO (${err.message})`);
    });

    socket.connect(port, host);
});
