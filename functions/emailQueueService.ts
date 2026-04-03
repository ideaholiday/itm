
import { getFirestore } from 'firebase-admin/firestore';
import { generateTemplate, EmailBranding } from './emailTemplates';
import { sendGmail } from './gmailService';

const getDb = () => getFirestore();

export interface EmailJob {
    id?: string;
    bookingId?: string;
    userId?: string;
    type: string;
    recipient: string;
    data: any;
    agentBranding?: Partial<EmailBranding>;
    status: 'PENDING' | 'SENT' | 'FAILED';
    retryCount: number;
    errorMessage?: string;
    createdAt: string;
    sentAt?: string;
}

/**
 * Adds a new email to the processing queue
 */
export const queueEmail = async (job: Omit<EmailJob, 'status' | 'retryCount' | 'createdAt'>) => {
    const newJob: EmailJob = {
        ...job,
        status: 'PENDING',
        retryCount: 0,
        createdAt: new Date().toISOString()
    };

    return getDb().collection('mail_queue').add(newJob);
};

/**
 * Processes a single email job
 */
export const processEmailJob = async (jobId: string, jobData: EmailJob) => {
    console.log(`[Queue] Processing Job: ${jobId} (${jobData.type})`);

    try {
        // 1. Generate Template
        const { subject, email_body_html } = generateTemplate(jobData.type, jobData.data, jobData.agentBranding);

        // 2. Send via Gmail
        const success = await sendGmail(jobData.recipient, subject, email_body_html);

        if (success) {
            // 3. Update Status & Log
            await getDb().collection('mail_queue').doc(jobId).update({
                status: 'SENT',
                sentAt: new Date().toISOString()
            });

            await getDb().collection('email_logs').add({
                jobId,
                bookingId: jobData.bookingId || null,
                type: jobData.type,
                recipient: jobData.recipient,
                subject,
                status: 'SENT',
                sentAt: new Date().toISOString(),
                retryCount: jobData.retryCount
            });

            return true;
        } else {
            throw new Error("Gmail API returned failure status.");
        }

    } catch (error: any) {
        console.error(`[Queue] Job ${jobId} Failed:`, error.message);

        const nextRetry = jobData.retryCount + 1;
        const isFinalFailure = nextRetry >= 3;

        await getDb().collection('mail_queue').doc(jobId).update({
            status: isFinalFailure ? 'FAILED' : 'PENDING',
            retryCount: nextRetry,
            errorMessage: error.message,
            lastAttemptAt: new Date().toISOString()
        });

        if (isFinalFailure) {
            await getDb().collection('email_logs').add({
                jobId,
                bookingId: jobData.bookingId || null,
                type: jobData.type,
                recipient: jobData.recipient,
                status: 'FAILED',
                errorMessage: error.message,
                failedAt: new Date().toISOString(),
                retryCount: nextRetry
            });
        }

        return false;
    }
};
