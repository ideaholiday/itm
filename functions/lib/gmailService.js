"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendGmail = void 0;
let oAuth2Client = null;
let googleLib = null;
const getGoogleLib = () => {
    if (googleLib)
        return googleLib;
    try {
        // Lazy load to prevent cold start issues
        googleLib = require('googleapis').google;
        return googleLib;
    }
    catch (e) {
        console.error("Failed to load googleapis", e);
        return null;
    }
};
const getCredentials = () => {
    return {
        client_id: process.env.GMAIL_CLIENT_ID || "",
        client_secret: process.env.GMAIL_CLIENT_SECRET || "",
        refresh_token: process.env.GMAIL_REFRESH_TOKEN || "",
        redirect_uri: "https://developers.google.com/oauthplayground"
    };
};
const getOAuthClient = () => {
    if (oAuth2Client)
        return oAuth2Client;
    try {
        const google = getGoogleLib();
        if (!google)
            return null;
        const creds = getCredentials();
        if (!creds.client_id || !creds.client_secret || !creds.refresh_token) {
            console.warn("Gmail Creds missing.");
            return null;
        }
        const client = new google.auth.OAuth2(creds.client_id, creds.client_secret, creds.redirect_uri);
        client.setCredentials({ refresh_token: creds.refresh_token });
        oAuth2Client = client;
        return client;
    }
    catch (e) {
        console.error("Failed to init OAuth2Client", e);
        return null;
    }
};
const sendGmail = async (to, subject, htmlBody) => {
    try {
        const google = getGoogleLib();
        if (!google)
            return false;
        const authClient = getOAuthClient();
        if (!authClient) {
            console.error("Gmail Client not initialized. Missing credentials.");
            return false;
        }
        const gmail = google.gmail({ version: 'v1', auth: authClient });
        // Construct MIME message manually to support HTML and UTF-8
        const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
        const messageParts = [
            `To: ${to}`,
            `Subject: ${utf8Subject}`,
            "MIME-Version: 1.0",
            "Content-Type: text/html; charset=utf-8",
            "",
            htmlBody
        ];
        const message = messageParts.join('\r\n');
        // Encode the message to Base64URL (RFC 4648)
        const encodedMessage = Buffer.from(message)
            .toString('base64')
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
        const res = await gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: encodedMessage,
            },
        });
        console.log("Gmail Send Response:", res.status, res.statusText);
        return true;
    }
    catch (error) {
        console.error("Gmail API Error Details:", error.message);
        if (error.response) {
            console.error("Gmail API Response Data:", error.response.data);
        }
        return false;
    }
};
exports.sendGmail = sendGmail;
//# sourceMappingURL=gmailService.js.map
