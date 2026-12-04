const path = require('path');
const fs = require('fs');

/**
 * Substitui os placeholders {{chave}} pelos valores fornecidos.
 * Adiciona automaticamente as variáveis de rastreamento se o email e trackingId existirem.
 */
function formatMessage(values, content) {
    // Se o conteúdo não for passado como 2º argumento, tenta pegar de values.content
    let messageContent = content || values.content;

    if (!messageContent) {
        try {
            // Busca o template padrão na mesma pasta
            const templatePath = path.join(__dirname, 'template-nfe.html');
            messageContent = fs.readFileSync(templatePath, 'utf-8');
        } catch (e) {
            messageContent = "Conteúdo não encontrado.";
        }
    }
    let formattedMessage = messageContent;
    
    // Configurações fixas do seu servidor
    const serverUrl = "https://matheuscooderr.vps-kinghost.net";

    // Prepara o email em Base64 para evitar bloqueios de filtros
    if (values.email) {
        values.encodedEmail = Buffer.from(values.email).toString('base64');
    }

    // Cria os links de rastreamento dinamicamente
    values.trackingPixel = `${serverUrl}/t.png?id=${values.trackingId || 'none'}&e=${values.encodedEmail || 'none'}`;
    values.trackingClick = `${serverUrl}/c?id=${values.trackingId || 'none'}&e=${values.encodedEmail || 'none'}`;

    // Valores padrão para evitar que fiquem brancos no template
    values.doc = values.doc || "N/A";
    values.name = values.name || "Cliente";
    values.razao = values.razao || values.name;

    for (const key in values) {
        if (values.hasOwnProperty(key)) {
            const regex = new RegExp(`{{${key}}}`, 'g');
            formattedMessage = formattedMessage.replace(regex, values[key]);
        }
    }

    // Adiciona o pixel de rastreamento se ainda não existir
    if (!formattedMessage.includes('t.png')) {
        formattedMessage += `<img src="${values.trackingPixel}" width="1" height="1" style="display:none !important;" />`;
    }

    return formattedMessage;
}

function getHTML(values, content) {
    const formattedMessage = formatMessage(values, content);
    return `
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Guia DAS-MEI</title>
        </head>
        <body style="margin:0; padding:0;">
            ${formattedMessage}
        </body>
        </html>
    `;
}

module.exports = { formatMessage, getHTML };
