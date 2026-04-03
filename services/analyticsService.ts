import { apiClient } from './apiClient';

export interface OmnichannelAnalytics {
    summary: {
        totalLeads: number;
        convertedLeads: number;
        conversionRate: string;
        activeCampaigns: number;
    };
    sourceStats: {
        whatsapp: number;
        email: number;
        manual: number;
    };
    campaignStats: {
        whatsapp: number;
        email: number;
    };
    agentPerformance: {
        name: string;
        leads: number;
        conversions: number;
    }[];
}

export const analyticsService = {
    async getOmnichannelStats() {
        return apiClient.get<{ success: true; data: OmnichannelAnalytics }>('/admin/analytics/omnichannel');
    }
};
