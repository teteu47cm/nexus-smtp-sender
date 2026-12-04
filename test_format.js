const { formatMessage } = require('./src/util/format.js');

const testValues = {
    email: 'alvo@teste.com',
    trackingId: 'envio_teste_123',
    name: 'João Silva',
    doc: '123.456.789-00'
};

const testContent = `
    <h1>Olá {{name}}</h1>
    <p>Seu documento é {{doc}}</p>
    <a href="{{trackingClick}}">Clique aqui</a>
`;

const result = formatMessage(testValues, testContent);
console.log('--- RESULTADO DO TESTE ---');
console.log(result);
console.log('--------------------------');
