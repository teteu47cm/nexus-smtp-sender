const path = require('path');
const fs = require('fs');

function formatMessage(values, content) {
    if (!content) return '';
    let formattedMessage = content;
    const serverUrl = (process.env.TRACKING_BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');

    if (values.email) {
        values.encodedEmail = Buffer.from(values.email).toString('base64');
    }

    values.trackingPixel = `${serverUrl}/t.png?id=${values.trackingId || 'none'}&e=${values.encodedEmail || 'none'}`;
    values.trackingClick = `${serverUrl}/c?id=${values.trackingId || 'none'}&e=${values.encodedEmail || 'none'}`;

    values.doc = values.doc || "N/A";
    values.name = values.name || "Cliente";
    values.razao = values.razao || values.name;

    for (const key in values) {
        if (values.hasOwnProperty(key)) {
            const regex = new RegExp(`{{${key}}}`, 'g');
            formattedMessage = formattedMessage.replace(regex, values[key]);
        }
    }

    if (!formattedMessage.includes('t.png')) {
        formattedMessage += `\n<img src="${values.trackingPixel}" width="1" height="1" style="display:none !important;" />`;
    }

    return formattedMessage;
}

function getHTML(content) {
    return `<!DOCTYPE html><html><body style="margin:0;padding:0;">${content}</body></html>`;
}

module.exports = { formatMessage, getHTML };
