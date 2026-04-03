import 'dotenv/config';
import axios from 'axios';
import admin from 'firebase-admin';

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

const WHATSAPP_BASE_URL = 'https://graph.facebook.com';
const WHATSAPP_API_VERSION = 'v22.0';

export interface WhatsAppMessage {
    id?: string;
    phone: string;
    message: string;
    direction: 'inbound' | 'outbound';
    createdAt?: string;
    status?: string;
}

export interface WhatsAppConversation {
    phone: string;
    name: string;
    lastMessage: string;
    lastMessageTime: string;
    unreadCount: number;
}

export interface WhatsAppLead {
    id: string;
    name?: string;
    mobile: string;
    interest?: string;
    status: string;
    last_interaction_at?: string;
}

export interface WhatsAppBotRule {
    id?: string;
    keyword: string;
    response: string;
    is_active?: boolean;
    is_lead_trigger?: boolean;
}

function getWhatsAppConfig() {
    return {
        accessToken: (process.env.WHATSAPP_ACCESS_TOKEN || '').trim(),
        phoneNumberId: (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim()
    };
}

export class WhatsAppService {
    /**
     * Standardized Phone Formatter
     * - Remove +, spaces, leading zeros
     * - Add default 91 prefix if 10 digits
     */
    static formatPhone(phone: string): string {
        let cleaned = phone.replace(/\D/g, '');
        // Remove leading zero if present
        if (cleaned.startsWith('0')) cleaned = cleaned.substring(1);
        // If 10 digits, add 91
        if (cleaned.length === 10) cleaned = '91' + cleaned;
        return cleaned;
    }

    /**
     * Send a template message
     * @param phone - Phone number
     * @param name - Customer Name
     * @param templateName - Name of the template (Meta approved)
     * @param campaignId - Optional Campaign ID for reporting
     */
    static async sendTemplateMessage(phone: string, name: string, templateId?: string, campaignId?: string) {
        const config = getWhatsAppConfig();
        if (!config.accessToken || !config.phoneNumberId) {
            console.error('[WhatsAppService] API not configured');
            throw new Error('WhatsApp API is not configured on the server. Please set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in environment variables.');
        }

        const normalizedPhone = this.formatPhone(phone);
        const endpoint = `${WHATSAPP_BASE_URL}/${WHATSAPP_API_VERSION}/${config.phoneNumberId}/messages`;
        
        const templateName = templateId || 'satte_followup';

        // COMPONENTS: Standard structure with name as parameter {{1}}
        const payload = {
            messaging_product: 'whatsapp',
            to: normalizedPhone,
            type: 'template',
            template: {
                name: templateName,
                language: { code: 'en' },
                components: [
                    {
                        type: 'header',
                        parameters: [
                            { type: 'text', text: name || 'Traveler' }
                        ]
                    },
                    {
                        type: 'body',
                        parameters: [
                            { type: 'text', text: name || 'Traveler' }
                        ]
                    }
                ]
            }
        };

        try {
            console.log(`[WhatsAppService] Sending template ${templateName} to ${normalizedPhone}...`);
            const response = await axios.post(endpoint, payload, {
                headers: { Authorization: `Bearer ${config.accessToken}` }
            });

            console.log(`[WhatsAppService] Meta Response: Success (ID: ${response.data.messages?.[0]?.id})`);

            const messageId = response.data.messages?.[0]?.id;

            // Log message and update contact
            try {
                const now = admin.firestore.FieldValue.serverTimestamp();
                
                // Store in whatsapp_messages
                await db.collection('whatsapp_messages').doc(messageId).set({
                    phone: normalizedPhone,
                    name: name,
                    messageId,
                    status: 'sent',
                    template: templateName,
                    campaignId: campaignId || null,
                    errorCode: null,
                    createdAt: now,
                    updatedAt: now
                });

                // Update Contact
                await db.collection('whatsapp_contacts').doc(normalizedPhone).set({
                    name: name,
                    phone: normalizedPhone,
                    lastMessage: `Template: ${templateName}`,
                    lastStatus: 'sent',
                    lastMessageId: messageId,
                    updatedAt: now
                }, { merge: true });

            } catch (e) {
                console.warn('[WhatsAppService] Firestore logging failed');
            }

            return response.data;
        } catch (error: any) {
            const errorMsg = error.response?.data?.error?.message || error.message;
            console.error(`[WhatsAppService] Template Error (${templateName}) for ${normalizedPhone}:`, errorMsg);

            // Log error to Firestore
            await db.collection('whatsapp_logs').add({
                phone: normalizedPhone,
                name,
                template: templateName,
                error: errorMsg,
                status: 'failed',
                direction: 'outbound',
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            });

            throw new Error(errorMsg);
        }
    }

    /**
     * Format number to 91XXXXXXXXXX
     * Handles 10-digit, 12-digit, and leading zeros
     */
    static formatNumber(phone: string): string {
        if (!phone) return '';
        
        let clean = phone.toString().replace(/\D/g, '');
        
        // Remove leading 0
        if (clean.length === 11 && clean.startsWith('0')) {
            clean = clean.substring(1);
        }
        
        // If 10 digits, assume India and add 91
        if (clean.length === 10) {
            clean = '91' + clean;
        }
        
        return clean;
    }

    /**
     * Get Campaign History
     */
    static async getCampaignHistory() {
        const snapshot = await db.collection('whatsapp_campaigns')
            .orderBy('createdAt', 'desc')
            .limit(50)
            .get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
}

export const whatsappService = {
    async getInbox(): Promise<WhatsAppConversation[]> {
        const response = await axios.get('/api/v1/admin/whatsapp/conversations');
        return response.data?.data || response.data || [];
    },

    async getChatHistory(phone: string): Promise<WhatsAppMessage[]> {
        const response = await axios.get(`/api/v1/admin/whatsapp/chat/${encodeURIComponent(phone)}`);
        return response.data?.data || response.data || [];
    },

    async sendReply(phone: string, message: string) {
        const response = await axios.post('/api/v1/admin/whatsapp/send-reply', { phone, message });
        return response.data;
    },

    async getLeads(page: number = 1, status: string = '', search: string = '') {
        const response = await axios.get('/api/v1/admin/whatsapp/leads', {
            params: { page, status, search }
        });
        return response.data;
    },

    async getBotRules(): Promise<WhatsAppBotRule[]> {
        const response = await axios.get('/api/v1/admin/whatsapp/bot-rules');
        return response.data?.data || response.data || [];
    },

    async saveBotRule(rule: WhatsAppBotRule) {
        const response = await axios.post('/api/v1/admin/whatsapp/bot-rules', rule);
        return response.data;
    },

    async deleteBotRule(id: string) {
        const response = await axios.delete(`/api/v1/admin/whatsapp/bot-rules/${encodeURIComponent(id)}`);
        return response.data;
    }
};
