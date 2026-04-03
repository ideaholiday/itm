import { apiClient } from './apiClient';

export interface PromotionContact {
    id: string;
    name: string;
    phone: string;
    email: string;
    city: string;
    tag: string;
    updatedAt: string;
    isUnsubscribed?: boolean;
}

export interface PromotionCampaign {
    id: string;
    name: string;
    message: string;
    status: 'pending' | 'processing' | 'completed' | 'error';
    totalContacts: number;
    sentCount: number;
    mediaUrl?: string;
    channels?: string[];
    emailSubject?: string;
    emailBody?: string;
    createdAt: string;
    isWhatsAppTemplate?: boolean;
    whatsappTemplateName?: string;
    whatsappTemplateLanguage?: string;
    stats?: {
        sent: number;
        delivered: number;
        read: number;
        failed: number;
    };
}

export const promotionService = {
    async importContacts(file: File, tag: string) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('tag', tag);
        
        const response = await fetch(`${apiClient.getBaseUrl()}/admin/promotions/import`, {
            method: 'POST',
            body: formData,
            // Header for auth if needed (apiClient should handle this, but for FormData it's tricky)
        });
        return response.json();
    },

    async getContacts(tag?: string) {
        const query = tag ? `?tag=${tag}` : '';
        return apiClient.get<PromotionContact[]>(`/admin/promotions/contacts${query}`);
    },

    async createCampaign(data: { 
        name: string; 
        message?: string; 
        contactIds: string[]; 
        mediaUrl?: string;
        channels: string[];
        emailSubject?: string;
        emailBody?: string;
        isWhatsAppTemplate?: boolean;
        whatsappTemplateName?: string;
        whatsappTemplateLanguage?: string;
    }) {
        return apiClient.post<{ success: true; campaignId: string }>('/admin/promotions/campaigns', data);
    },

    async getCampaign(id: string) {
        return apiClient.get<PromotionCampaign>(`/admin/promotions/campaigns/${id}`);
    },
    
    async getCampaigns() {
        return apiClient.get<PromotionCampaign[]>('/admin/promotions/campaigns');
    },

    async getStats() {
        return apiClient.get<{
            totalContacts: number;
            totalCampaigns: number;
            totalSent: number;
            totalRead: number;
            totalDelivered: number;
            efficiency: number;
        }>('/admin/promotions/stats');
    },

    async addContact(contact: Omit<PromotionContact, 'id' | 'updatedAt'>) {
        return apiClient.post<{ success: true; id: string }>('/admin/promotions/contacts', contact);
    },

    async updateContact(id: string, updates: Partial<PromotionContact>) {
        return apiClient.patch<{ success: true }>(`/admin/promotions/contacts/${id}`, updates);
    },

    async deleteContact(id: string) {
        return apiClient.delete<{ success: true }>(`/admin/promotions/contacts/${id}`);
    }
};
