import { apiClient } from './apiClient';
import { Lead } from '../types';

export const leadService = {
    async getLeads(params: { status?: string; search?: string; source?: string }) {
        const query = new URLSearchParams(params as any).toString();
        return apiClient.get<{ success: true; data: Lead[] }>(`/admin/leads?${query}`);
    },

    async assignLead(leadId: string, agentId: string) {
        return apiClient.patch(`/admin/leads/${leadId}/assign`, { agentId });
    },

    async getStaff() {
        return apiClient.get<{ success: true; data: { id: string; name: string }[] }>('/admin/staff');
    }
};
