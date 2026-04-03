"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processEmailJob = exports.queueEmail = void 0;
const firestore_1 = require("firebase-admin/firestore");
const emailTemplates_1 = require("./emailTemplates");
const gmailService_1 = require("./gmailService");
const getDb = () => (0, firestore_1.getFirestore)();
/**
 * Adds a new email to the processing queue
 */
const queueEmail = async (job) => {
    const newJob = Object.assign(Object.assign({}, job), { status: 'PENDING', retryCount: 0, createdAt: new Date().toISOString() });
    return getDb().collection('mail_queue').add(newJob);
};
exports.queueEmail = queueEmail;
/**
 * Processes a single email job
 */
const processEmailJob = async (jobId, jobData) => {
    console.log(`[Queue] Processing Job: ${jobId} (${jobData.type})`);
    try {
        // 1. Generate Template
        const { subject, email_body_html } = (0, emailTemplates_1.generateTemplate)(jobData.type, jobData.data, jobData.agentBranding);
        // 2. Send via Gmail
        const success = await (0, gmailService_1.sendGmail)(jobData.recipient, subject, email_body_html);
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
        }
        else {
            throw new Error("Gmail API returned failure status.");
        }
    }
    catch (error) {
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
exports.processEmailJob = processEmailJob;
//# sourceMappingURL=emailQueueService.js.map