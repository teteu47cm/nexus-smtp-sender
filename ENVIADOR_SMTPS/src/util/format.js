import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Substitui os placeholders {{chave}} pelos valores fornecidos.
 * Adiciona automaticamente as variáveis de rastreamento se o email e trackingId existirem.
 */
export function formatMessage(values, content) {
    let formattedMessage = content;
    
    const serverUrl = (process.env.TRACKING_BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
    const redirectUrl = process.env.TRACKING_CLICK_REDIRECT_URL || 'https://example.com';

    // Prepara o email em Base64 para evitar bloqueios de filtros
    if (values.email) {
        values.encodedEmail = Buffer.from(values.email).toString('base64');
    }

    // Cria os links de rastreamento dinamicamente
    values.trackingPixel = `${serverUrl}/t.png?id=${values.trackingId}&e=${values.encodedEmail}`;
    values.trackingClick = `${serverUrl}/c?id=${values.trackingId}&e=${values.encodedEmail}`;

    for (const key in values) {
        if (values.hasOwnProperty(key)) {
            const regex = new RegExp(`{{${key}}}`, 'g');
            formattedMessage = formattedMessage.replace(regex, values[key]);
        }
    }
    return formattedMessage;
}

export function getHTML(values, content) {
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

export default { formatMessage, getHTML };1