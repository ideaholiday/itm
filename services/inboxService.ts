import { apiClient } from './apiClient';

export interface InboxConversation {
    id: string;
    phone: string;
    name: string;
    type: 'whatsapp' | 'email';
    lastMessage: string;
    lastTime: string;
    unreadCount: number;
}

export interface InboxMessage {
    id: string;
    channel: 'whatsapp' | 'email';
    body: string;
    direction: 'inbound' | 'outbound';
    status: string;
    createdAt: string;
    isBotReply?: boolean;
}

export const inboxService = {
    async getConversations() {
        return apiClient.get<{ success: true; data: InboxConversation[] }>('/admin/inbox/conversations');
    },

    async getHistory(phone: string) {
        return apiClient.get<{ success: true; data: InboxMessage[] }>(`/admin/inbox/history/${phone}`);
    },

    async sendMessage(data: { phone: string; channel: 'whatsapp' | 'email'; message: string; subject?: string; email?: string }) {
        return apiClient.post<{ success: true }>('/admin/inbox/send', data);
    }
};
