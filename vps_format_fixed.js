const fs = require('node:fs');
const path = require('node:path');

function formatMessage(values = {}, htmlContent = null) {
    const serverUrl = (process.env.TRACKING_BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
    
    // 1. Define o conteúdo: Prioriza o que vem do painel, depois o template local
    let content = htmlContent || values.content;
    if (!content) {
        try {
            content = fs.readFileSync(path.join(__dirname, 'template-nfe.html'), 'utf-8');
        } catch (e) {
            content = '<body><h1>Olá {{name}}</h1><p>Seu relatório CNPJ {{doc}} está disponível.</p></body>';
        }
    }

    // 2. Processamento de Nomes e CNPJ
    const fullName = values.name || 'Empreendedor';
    values.first_name = fullName.split(' ')[0];
    values.doc = values.doc || 'N/A';
    values.cnpj = values.doc; // Alias para compatibilidade

    // 3. Rastreamento
    const encodedEmail = values.email ? Buffer.from(values.email).toString('base64') : 'none';
    const trkId = values.trackingId || 'none';
    
    values.trackingPixel = `${serverUrl}/t.png?id=${trkId}&e=${encodedEmail}`;
    values.trackingClick = `${serverUrl}/c?id=${trkId}&e=${encodedEmail}`;

    // 4. Substituição de Placeholders
    let formatted = content;
    for (const key in values) {
        const regex = new RegExp('{{' + key + '}}', 'g');
        formatted = formatted.replace(regex, values[key]);
    }

    // 5. Injeção segura do Pixel (se não houver)
    if (!formatted.includes('t.png')) {
        const pixelTag = `<img src="${values.trackingPixel}" width="1" height="1" style="display:none !important;" />`;
        if (formatted.includes('</body>')) {
            formatted = formatted.replace('</body>', pixelTag + '</body>');
        } else {
            formatted += pixelTag;
        }
    }

    return formatted;
}

module.exports = { formatMessage };
