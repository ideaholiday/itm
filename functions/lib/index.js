"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.whatsappDripScheduler = exports.whatsappWebhook = exports.sendWelcomeEmail = exports.sendVisitingCardEmail = exports.testGmailConnection = exports.razorpayWebhook = exports.verifyRazorpayPayment = exports.createRazorpayOrder = exports.sendBookingEmail = exports.paymentReminderCron = exports.processMailQueue = exports.sendSmtpEmail = void 0;
const functions = __importStar(require("firebase-functions/v1"));
const app_1 = require("firebase-admin/app");
const firestore_1 = require("firebase-admin/firestore");
// @ts-ignore
const nodemailer = __importStar(require("nodemailer"));
const crypto = __importStar(require("crypto"));
const axios_1 = __importDefault(require("axios"));
const dotenv = __importStar(require("dotenv"));
const gmailService_1 = require("./gmailService");
const emailQueueService_1 = require("./emailQueueService");
// Load environment variables from .env file if it exists
dotenv.config();
// Initialize Admin safely
if ((0, app_1.getApps)().length === 0) {
    (0, app_1.initializeApp)();
}
const db = (0, firestore_1.getFirestore)();
// --- CONFIGURATION ---
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || "Ideaholidaytourmakerkey3737";
// WhatsApp Config
// No verify token here, use local or env in webhook
const escapeHtml = (value) => value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
const buildRichTextEmail = (body) => {
    const safeBody = escapeHtml(body).replace(/\n/g, '<br>');
    return `
        <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6;">
            ${safeBody}
        </div>
    `;
};
// Helper for Nodemailer Fallback
const sendSmtpEmail = async (to, subject, html) => {
    var _a, _b;
    try {
        const config = { email: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } };
        // Only attempt if config exists
        if (!((_a = config.email) === null || _a === void 0 ? void 0 : _a.user) || !((_b = config.email) === null || _b === void 0 ? void 0 : _b.pass)) {
            // Log warning but don't crash if config is missing in dev
            console.warn("SMTP config missing. Skipping SMTP fallback.");
            return false;
        }
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: config.email.user,
                pass: config.email.pass
            }
        });
        await transporter.sendMail({
            from: `"Idea Holiday" <${config.email.user}>`,
            to,
            subject,
            html
        });
        return true;
    }
    catch (e) {
        console.error("SMTP Error:", e);
        return false;
    }
};
exports.sendSmtpEmail = sendSmtpEmail;
// --- EMAIL QUEUE PROCESSOR ---
exports.processMailQueue = functions.firestore
    .document('mail_queue/{jobId}')
    .onCreate(async (snap, context) => {
    const jobId = context.params.jobId;
    const jobData = snap.data();
    if (jobData.status !== 'PENDING')
        return null;
    return (0, emailQueueService_1.processEmailJob)(jobId, jobData);
});
// --- AUTOMATED PAYMENT REMINDERS (CRON) ---
// Runs every day at 09:00 AM IST
exports.paymentReminderCron = functions.pubsub
    .schedule('0 9 * * *')
    .timeZone('Asia/Kolkata')
    .onRun(async (context) => {
    const today = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(today.getDate() + 3);
    const dateStr = threeDaysFromNow.toISOString().split('T')[0];
    console.log(`[Cron] Checking for payments due on ${dateStr}`);
    // Find bookings with balance > 0 and due date in 3 days
    const bookingsSnap = await db.collection('bookings')
        .where('paymentStatus', 'in', ['PENDING', 'PARTIALLY_PAID'])
        .where('balanceAmount', '>', 0)
        .get();
    const reminderPromises = bookingsSnap.docs.map(async (doc) => {
        const booking = doc.data();
        // Simple check if due date matches (in real app, use Firestore date queries)
        if (booking.paymentDueDate === dateStr) {
            console.log(`[Cron] Queuing reminder for ${booking.uniqueRefNo}`);
            // Fetch Agent Branding
            const agentSnap = await db.collection('users').doc(booking.agentId).get();
            const agent = agentSnap.data();
            await (0, emailQueueService_1.queueEmail)({
                bookingId: doc.id,
                type: 'PAYMENT_REMINDER',
                recipient: agent === null || agent === void 0 ? void 0 : agent.email,
                data: Object.assign(Object.assign({}, booking), { agentName: agent === null || agent === void 0 ? void 0 : agent.name, dueDate: booking.paymentDueDate }),
                agentBranding: agent === null || agent === void 0 ? void 0 : agent.branding
            });
        }
    });
    await Promise.all(reminderPromises);
    return null;
});
// --- EMAIL AUTOMATION FUNCTION (REFACTORED TO QUEUE) ---
exports.sendBookingEmail = functions.runWith({ memory: '512MB', timeoutSeconds: 60 }).https.onCall(async (data, context) => {
    try {
        if (!context.auth)
            return { success: false, message: 'User must be logged in.' };
        if (!data || !data.bookingId)
            return { success: false, message: 'Booking ID is required' };
        const { bookingId, type } = data;
        const bookingSnap = await db.collection('bookings').doc(bookingId).get();
        if (!bookingSnap.exists)
            return { success: false, message: "Booking not found" };
        const booking = bookingSnap.data();
        if (!(booking === null || booking === void 0 ? void 0 : booking.agentId))
            return { success: false, message: "No Agent linked" };
        const agentSnap = await db.collection('users').doc(booking.agentId).get();
        const agent = agentSnap.data();
        if (!(agent === null || agent === void 0 ? void 0 : agent.email))
            return { success: false, message: "Agent email missing" };
        // Queue the email instead of sending directly
        const emailJob = {
            bookingId,
            type: type || 'BOOKING_CONFIRMATION',
            recipient: agent.email,
            data: Object.assign(Object.assign({}, booking), { agentName: agent.name, companyName: agent.companyName })
        };
        if (agent.branding) {
            emailJob.agentBranding = agent.branding;
        }
        await (0, emailQueueService_1.queueEmail)(emailJob);
        return { success: true, message: "Email has been queued for delivery." };
    }
    catch (error) {
        console.error("Error queuing email:", error);
        return { success: false, message: error.message };
    }
});
// --- RAZORPAY FUNCTIONS ---
exports.createRazorpayOrder = functions.https.onCall(async (data, context) => {
    var _a, _b;
    try {
        const DEPLOYMENT_ID = "DEPLOY_V5_FIX_REGION";
        console.log(`createRazorpayOrder [${DEPLOYMENT_ID}] called`);
        // 1. Auth Check
        if (!context.auth) {
            console.warn("Unauthenticated attempt to create order");
            throw new functions.https.HttpsError('unauthenticated', 'User must be logged in.');
        }
        // 2. Input Validation
        if (!data)
            throw new functions.https.HttpsError('invalid-argument', 'Data is required');
        const { amount, currency, receipt } = data;
        console.log(`Received request: amount=${amount}, currency=${currency}, receipt=${receipt}`);
        const keyId = process.env.RAZORPAY_KEY_ID || "";
        const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
        if (!keyId || !keySecret) {
            console.error("Razorpay credentials missing");
            throw new functions.https.HttpsError('failed-precondition', 'Server configuration error: Missing Credentials.');
        }
        // 4. Amount Conversion
        // Ensure amount is a number and convert to paise (Integer)
        // We expect input 'amount' to be in Rupees (e.g. 100)
        const amountInRupees = Number(amount);
        const amountInPaise = Math.round(amountInRupees * 100);
        console.log(`Amount Conversion: ${amount} INR -> ${amountInRupees} INR -> ${amountInPaise} paise`);
        if (isNaN(amountInPaise) || amountInPaise < 100) {
            console.error(`Invalid amount: ${amount} -> ${amountInPaise}`);
            throw new functions.https.HttpsError('invalid-argument', 'Invalid amount. Minimum 1 INR required.');
        }
        // 5. Receipt Validation (Razorpay max length 40)
        const cleanReceipt = (receipt || 'receipt').toString().substring(0, 40);
        // 6. API Call
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        try {
            console.log(`Sending request to Razorpay API with amount: ${amountInPaise}`);
            const response = await axios_1.default.post('https://api.razorpay.com/v1/orders', {
                amount: amountInPaise,
                currency: currency || 'INR',
                receipt: cleanReceipt,
                notes: data.notes || {}
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Basic ${auth}`
                },
                timeout: 10000 // 10s timeout
            });
            console.log("Razorpay Order Created Successfully:", response.data.id);
            return response.data;
        }
        catch (axiosError) {
            console.error("Razorpay API Failed:", axiosError.message);
            if (axiosError.response) {
                console.error("Razorpay Response:", JSON.stringify(axiosError.response.data));
                const errorDesc = ((_b = (_a = axiosError.response.data) === null || _a === void 0 ? void 0 : _a.error) === null || _b === void 0 ? void 0 : _b.description) || "Unknown Razorpay Error";
                throw new functions.https.HttpsError('aborted', `Razorpay: ${errorDesc}`);
            }
            else if (axiosError.request) {
                console.error("No response from Razorpay");
                throw new functions.https.HttpsError('unavailable', 'Razorpay API unreachable');
            }
            else {
                throw new functions.https.HttpsError('internal', `Request Setup Failed: ${axiosError.message}`);
            }
        }
    }
    catch (error) {
        console.error("createRazorpayOrder Critical Error:", error);
        if (error instanceof functions.https.HttpsError)
            throw error;
        throw new functions.https.HttpsError('internal', `Order Creation Failed: ${error.message}`);
    }
});
exports.verifyRazorpayPayment = functions.https.onCall(async (data, context) => {
    try {
        // 1. Auth Check
        if (!context.auth) {
            console.warn("Verify Payment: Unauthenticated attempt");
            throw new functions.https.HttpsError('unauthenticated', 'User must be logged in.');
        }
        // 2. Structured Logging
        functions.logger.info("Verify Payment Request:", {
            uid: context.auth.uid,
            orderId: data.razorpay_order_id,
            paymentId: data.razorpay_payment_id
        });
        // 3. Input Validation
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = data;
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            console.error("Verify Payment: Missing fields", data);
            throw new functions.https.HttpsError('invalid-argument', 'Missing required payment details.');
        }
        // 4. Secret Management
        // FORCE NEW SECRET
        const keySecret = "ZrR0GK2M5boPxdEZGtc3w7TK";
        if (!keySecret) {
            console.error("CRITICAL: Razorpay Key Secret missing in environment.");
            throw new functions.https.HttpsError('failed-precondition', 'Server configuration error: Missing Secret.');
        }
        // Log secret length to verify it's not empty/malformed (don't log the secret!)
        functions.logger.info(`Secret loaded. Length: ${keySecret.length}`);
        // 5. Signature Verification
        const orderIdStr = String(razorpay_order_id || '').trim();
        const paymentIdStr = String(razorpay_payment_id || '').trim();
        const signatureStr = String(razorpay_signature || '').trim();
        if (!orderIdStr || !paymentIdStr || !signatureStr) {
            functions.logger.error("Verify Payment: Missing or empty fields after conversion", { orderIdStr, paymentIdStr, signatureStr });
            throw new functions.https.HttpsError('invalid-argument', 'Payment details cannot be empty.');
        }
        const generated_signature = crypto
            .createHmac('sha256', keySecret)
            .update(orderIdStr + "|" + paymentIdStr)
            .digest('hex');
        if (generated_signature === signatureStr) {
            functions.logger.info("Signature Verified Successfully with Key Secret", { paymentId: paymentIdStr, orderId: orderIdStr });
            return { success: true };
        }
        // Fallback: Try with Webhook Secret (sometimes misconfigured by users)
        const alt_signature = crypto
            .createHmac('sha256', WEBHOOK_SECRET)
            .update(orderIdStr + "|" + paymentIdStr)
            .digest('hex');
        if (alt_signature === signatureStr) {
            functions.logger.info("Signature Verified Successfully with Webhook Secret", { paymentId: paymentIdStr, orderId: orderIdStr });
            return { success: true };
        }
        functions.logger.error("Signature Mismatch", {
            orderId: orderIdStr,
            paymentId: paymentIdStr,
            received: signatureStr,
            expectedWithKey: generated_signature,
            expectedWithWebhook: alt_signature
        });
        return {
            success: false,
            message: "Invalid payment signature. Verification failed.",
            debug: process.env.NODE_ENV === 'development' ? { expected: generated_signature } : undefined
        };
    }
    catch (error) {
        console.error("Verify Payment Critical Error:", error);
        functions.logger.error("Verify Payment Exception", {
            message: error.message,
            stack: error.stack,
            data: data
        });
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError('internal', error.message || 'Internal verification error');
    }
});
exports.razorpayWebhook = functions.https.onRequest(async (req, res) => {
    var _a, _b, _c, _d, _e;
    const signature = req.headers['x-razorpay-signature'];
    const body = req.rawBody;
    console.log("Razorpay Webhook Received", {
        event: (_a = req.body) === null || _a === void 0 ? void 0 : _a.event,
        paymentId: (_e = (_d = (_c = (_b = req.body) === null || _b === void 0 ? void 0 : _b.payload) === null || _c === void 0 ? void 0 : _c.payment) === null || _d === void 0 ? void 0 : _d.entity) === null || _e === void 0 ? void 0 : _e.id
    });
    if (!signature || !body) {
        console.warn("Webhook missing signature or body");
        res.status(400).send('Missing signature or body');
        return;
    }
    const expectedSignature = crypto
        .createHmac('sha256', WEBHOOK_SECRET)
        .update(body)
        .digest('hex');
    if (signature !== expectedSignature) {
        console.error("Invalid Webhook Signature", {
            received: signature,
            expected: expectedSignature,
            secretLength: WEBHOOK_SECRET.length
        });
        res.status(400).send('Invalid signature');
        return;
    }
    const event = req.body.event;
    const payload = req.body.payload.payment.entity;
    if (event === 'payment.captured' || event === 'payment.authorized') {
        const notes = payload.notes || {};
        const amount = payload.amount / 100;
        const paymentId = payload.id;
        console.log(`Processing ${event} for ${paymentId}, amount: ${amount}`);
        try {
            if (notes.paymentType === 'BOOKING' && notes.bookingId) {
                await handleBookingPayment(notes.bookingId, paymentId, amount, payload.method);
            }
            else if (notes.paymentType === 'WALLET' && notes.userId) {
                await handleWalletTopup(notes.userId, paymentId, amount);
            }
            else {
                console.warn("Webhook payload missing recognized notes", notes);
            }
        }
        catch (err) {
            console.error("Webhook Processing Error:", err);
            res.status(500).send('Internal Error');
            return;
        }
    }
    res.json({ status: 'ok' });
});
async function handleBookingPayment(bookingId, paymentId, amount, method) {
    const bookingRef = db.collection('bookings').doc(bookingId);
    const reference = `Gateway: ${paymentId}`;
    await db.runTransaction(async (transaction) => {
        const bookingSnap = await transaction.get(bookingRef);
        if (!bookingSnap.exists) {
            console.error(`Booking ${bookingId} not found in webhook`);
            return;
        }
        const booking = bookingSnap.data();
        // Duplicate Check
        const existingPayments = (booking === null || booking === void 0 ? void 0 : booking.payments) || [];
        if (existingPayments.some((p) => p.reference === reference)) {
            console.log(`Payment ${paymentId} already recorded for booking ${bookingId}. Skipping.`);
            return;
        }
        const newPaid = ((booking === null || booking === void 0 ? void 0 : booking.paidAmount) || 0) + amount;
        let newStatus = booking === null || booking === void 0 ? void 0 : booking.paymentStatus;
        if (newPaid >= (((booking === null || booking === void 0 ? void 0 : booking.totalAmount) || 0) - 0.5))
            newStatus = 'PAID_IN_FULL';
        else if (newPaid > 0)
            newStatus = 'PARTIALLY_PAID';
        const paymentEntry = {
            id: `pay_webhook_${paymentId}`,
            type: 'BALANCE',
            amount: amount,
            date: new Date().toISOString(),
            mode: 'ONLINE',
            reference: reference,
            receiptNumber: `RCPT-W-${Date.now()}`,
            recordedBy: 'SYSTEM_WEBHOOK',
            verificationStatus: 'VERIFIED',
            source: 'RAZORPAY_WEBHOOK'
        };
        transaction.update(bookingRef, {
            paidAmount: newPaid,
            balanceAmount: Math.max(0, ((booking === null || booking === void 0 ? void 0 : booking.totalAmount) || 0) - newPaid),
            paymentStatus: newStatus,
            payments: firestore_1.FieldValue.arrayUnion(paymentEntry),
            updatedAt: new Date().toISOString()
        });
        console.log(`Successfully updated booking ${bookingId} with payment ${paymentId}`);
    });
}
async function handleWalletTopup(userId, paymentId, amount) {
    const userRef = db.collection('users').doc(userId);
    const auditRef = db.collection('audit_logs');
    // Check if this payment was already processed for this user
    const existingLogs = await auditRef
        .where('entityType', '==', 'PAYMENT')
        .where('entityId', '==', paymentId)
        .where('action', '==', 'WALLET_TOPUP')
        .get();
    if (!existingLogs.empty) {
        console.log(`Wallet top-up ${paymentId} already processed for user ${userId}. Skipping.`);
        return;
    }
    await db.runTransaction(async (transaction) => {
        const userSnap = await transaction.get(userRef);
        if (!userSnap.exists)
            return;
        const userData = userSnap.data();
        const currentBalance = (userData === null || userData === void 0 ? void 0 : userData.walletBalance) || 0;
        const newBalance = currentBalance + amount;
        transaction.update(userRef, {
            walletBalance: newBalance,
            updatedAt: new Date().toISOString()
        });
        const logEntry = {
            entityType: 'PAYMENT',
            entityId: paymentId,
            action: 'WALLET_TOPUP',
            description: `Wallet top-up via Webhook. Amount: ${amount}`,
            performedById: userId,
            performedByName: 'Razorpay Webhook',
            timestamp: new Date().toISOString(),
            newValue: { amount, gatewayId: paymentId, verified: true, newBalance }
        };
        transaction.set(auditRef.doc(), logEntry);
    });
    console.log(`Successfully topped up wallet for user ${userId} with payment ${paymentId}`);
}
exports.testGmailConnection = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'User must be logged in.');
    const { email } = data;
    if (!email)
        throw new functions.https.HttpsError('invalid-argument', 'Email is required.');
    try {
        const sent = await (0, gmailService_1.sendGmail)(email, "Gmail API Test - Idea Holiday", "<h1>Connection Successful!</h1><p>This is a test email from the Idea Holiday system to verify your Gmail API configuration.</p>");
        return { success: sent, message: sent ? "Test email sent successfully." : "Failed to send test email. Check logs." };
    }
    catch (error) {
        return { success: false, message: error.message };
    }
});
exports.sendVisitingCardEmail = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'User must be logged in.');
    const to = ((data === null || data === void 0 ? void 0 : data.to) || '').toString().trim();
    const subject = ((data === null || data === void 0 ? void 0 : data.subject) || '').toString().trim();
    const body = ((data === null || data === void 0 ? void 0 : data.body) || '').toString().trim();
    if (!to)
        throw new functions.https.HttpsError('invalid-argument', 'Recipient email is required.');
    if (!subject)
        throw new functions.https.HttpsError('invalid-argument', 'Email subject is required.');
    if (!body)
        throw new functions.https.HttpsError('invalid-argument', 'Email body is required.');
    try {
        const sent = await (0, gmailService_1.sendGmail)(to, subject, buildRichTextEmail(body));
        return {
            success: sent,
            message: sent ? 'Email sent successfully.' : 'Failed to send email. Check Gmail API configuration.'
        };
    }
    catch (error) {
        console.error('sendVisitingCardEmail error:', error);
        return {
            success: false,
            message: error.message || 'Unable to send email.'
        };
    }
});
exports.sendWelcomeEmail = functions.firestore.document('users/{userId}').onCreate(async (snap, context) => {
    const user = snap.data();
    if (!(user === null || user === void 0 ? void 0 : user.email))
        return null;
    await (0, emailQueueService_1.queueEmail)({
        userId: context.params.userId,
        type: 'WELCOME_AGENT',
        recipient: user.email,
        data: {
            name: user.name || 'Partner'
        }
    });
    return null;
});
/**
 * Task 4: Source Detection Function
 */
function detectSource(text) {
    if (!text)
        return "QR";
    if (text.includes("(Agents)"))
        return "Agents";
    if (text.includes("(Website)"))
        return "Website";
    if (text.includes("(Instagram)"))
        return "Instagram";
    if (text.includes("(B2C)"))
        return "B2C";
    return "QR";
}
/**
 * Task 10+: WhatsApp Webhook (Safe & Reliable)
 */
exports.whatsappWebhook = functions.https.onRequest(async (req, res) => {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k;
    console.log("Webhook triggered");
    // 1. Verification (GET)
    if (req.method === 'GET') {
        const mode = req.query['hub.mode'];
        const token = req.query['hub.verify_token'];
        const challenge = req.query['hub.challenge'];
        const WHATSAPP_WEBHOOK_VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'idea_holiday_secret';
        if (mode === 'subscribe' && token === WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
            console.log('Webhook Verified');
            res.status(200).send(challenge);
        }
        else {
            res.sendStatus(403);
        }
        return;
    }
    // 2. Data Handling (POST)
    if (req.method === 'POST') {
        try {
            // Task 1: Safe Payload Parsing
            const entry = (_a = req.body.entry) === null || _a === void 0 ? void 0 : _a[0];
            const change = (_b = entry === null || entry === void 0 ? void 0 : entry.changes) === null || _b === void 0 ? void 0 : _b[0];
            const value = change === null || change === void 0 ? void 0 : change.value;
            const message = (_c = value === null || value === void 0 ? void 0 : value.messages) === null || _c === void 0 ? void 0 : _c[0];
            const contact = (_d = value === null || value === void 0 ? void 0 : value.contacts) === null || _d === void 0 ? void 0 : _d[0];
            if (!message) {
                res.sendStatus(200);
                return;
            }
            // Task 2: Extract Required Fields
            const phone = message.from;
            const text = ((_e = message.text) === null || _e === void 0 ? void 0 : _e.body) || "No message";
            const name = ((_f = contact === null || contact === void 0 ? void 0 : contact.profile) === null || _f === void 0 ? void 0 : _f.name) || "Unknown User";
            const source = detectSource(text);
            console.log("Saving lead:", phone);
            console.log("Source detected:", source);
            // Task 3: Save Lead First (CRITICAL)
            const contactRef = db.collection("contacts").doc(phone);
            const contactDoc = await contactRef.get();
            const existing = contactDoc.exists ? contactDoc.data() : null;
            await contactRef.set({
                phone: phone,
                name: name,
                last_message: text,
                source: source,
                last_activity_at: firestore_1.FieldValue.serverTimestamp(),
                created_at: (existing === null || existing === void 0 ? void 0 : existing.created_at) || firestore_1.FieldValue.serverTimestamp()
            }, { merge: true });
            console.log("Lead saved successfully");
            // Task 5: QR Leads Collection (Safe Upsert)
            const qrLeadRef = db.collection('qr_leads').doc(phone);
            const qrLeadDoc = await qrLeadRef.get();
            if (!qrLeadDoc.exists) {
                await qrLeadRef.set({
                    phone: phone,
                    name: name,
                    source: source,
                    first_seen_at: firestore_1.FieldValue.serverTimestamp(),
                    last_message: text
                });
            }
            else {
                await qrLeadRef.update({
                    last_message: text
                });
            }
            // Legacy compatibility (whatsapp_contacts)
            await db.collection('whatsapp_contacts').doc(phone).set({
                name: name,
                phone: phone,
                lastMessage: text,
                lastStatus: 'received',
                status: 'replied',
                source: existing ? undefined : source,
                last_activity_at: firestore_1.FieldValue.serverTimestamp(),
                updatedAt: firestore_1.FieldValue.serverTimestamp()
            }, { merge: true });
            // Status Updates for Campaigns
            if ((_g = value === null || value === void 0 ? void 0 : value.statuses) === null || _g === void 0 ? void 0 : _g[0]) {
                const statusObj = value.statuses[0];
                await db.collection('whatsapp_messages').doc(statusObj.id).set({
                    status: statusObj.status,
                    errorCode: ((_j = (_h = statusObj.errors) === null || _h === void 0 ? void 0 : _h[0]) === null || _j === void 0 ? void 0 : _j.code) || null,
                    updatedAt: firestore_1.FieldValue.serverTimestamp()
                }, { merge: true });
            }
            // Task 5: Drip / Reply Logic (AFTER SAVE)
            // Stop drip on reply
            try {
                const dripAssignmentRef = db.collection('drip_assignments').doc(phone);
                const dripDoc = await dripAssignmentRef.get();
                if (dripDoc.exists && ((_k = dripDoc.data()) === null || _k === void 0 ? void 0 : _k.status) === 'active') {
                    await dripAssignmentRef.update({
                        status: 'stopped',
                        stopReason: 'user_reply',
                        updatedAt: firestore_1.FieldValue.serverTimestamp()
                    });
                }
            }
            catch (dripErr) { }
            // Auto-assign drip for NEW leads
            if (!existing) {
                try {
                    const defaultDripId = 'welcome_drip';
                    let campaignDoc = await db.collection('drip_campaigns').doc(defaultDripId).get();
                    if (campaignDoc.exists) {
                        await db.collection('drip_assignments').doc(phone).set({
                            phone: phone,
                            name: name,
                            campaignId: defaultDripId,
                            currentStepIndex: 0,
                            startDate: firestore_1.FieldValue.serverTimestamp(),
                            status: 'active',
                            createdAt: firestore_1.FieldValue.serverTimestamp(),
                            updatedAt: firestore_1.FieldValue.serverTimestamp()
                        });
                        await contactRef.update({ status: 'in_drip' });
                    }
                }
                catch (err) { }
            }
        }
        catch (error) {
            console.error("Webhook error:", error);
        }
        res.sendStatus(200);
        return;
    }
    res.status(405).send('Method Not Allowed');
});
/**
 * Task 14: Scheduled Function for Drip Campaigns
 * Runs every hour to check for pending drip messages.
 */
exports.whatsappDripScheduler = functions.pubsub
    .schedule('every 1 hours')
    .onRun(async (context) => {
    console.log('[DripScheduler] Running hourly drip check...');
    const now = firestore_1.Timestamp.now();
    const nowMs = now.toMillis();
    try {
        // 1. Fetch all active assignments
        const assignmentsSnap = await db.collection('drip_assignments')
            .where('status', '==', 'active')
            .get();
        if (assignmentsSnap.empty) {
            console.log('[DripScheduler] No active assignments found.');
            return null;
        }
        console.log(`[DripScheduler] Processing ${assignmentsSnap.size} assignments...`);
        for (const assignmentDoc of assignmentsSnap.docs) {
            const assignment = assignmentDoc.data();
            const assignmentId = assignmentDoc.id;
            // 2. Fetch the campaign definition
            const campaignDoc = await db.collection('drip_campaigns').doc(assignment.campaignId).get();
            if (!campaignDoc.exists) {
                console.warn(`[DripScheduler] Campaign ${assignment.campaignId} not found for assignment ${assignmentId}`);
                continue;
            }
            const campaign = campaignDoc.data();
            const steps = (campaign === null || campaign === void 0 ? void 0 : campaign.steps) || [];
            const currentStepIndex = assignment.currentStepIndex || 0;
            if (currentStepIndex >= steps.length) {
                await assignmentDoc.ref.update({ status: 'completed', updatedAt: now });
                continue;
            }
            const nextStep = steps[currentStepIndex];
            const startDateMs = assignment.startDate.toMillis();
            const targetTimeMs = startDateMs + (nextStep.day * 24 * 60 * 60 * 1000);
            // 3. Check if it's time to send
            if (nowMs >= targetTimeMs) {
                console.log(`[DripScheduler] Sending Step ${currentStepIndex} (Day ${nextStep.day}) to ${assignment.phone}`);
                try {
                    const success = await sendWhatsAppTemplateFunc(assignment.phone, assignment.name, nextStep.template);
                    if (success) {
                        const nextIndex = currentStepIndex + 1;
                        const newStatus = nextIndex >= steps.length ? 'completed' : 'active';
                        await assignmentDoc.ref.update({
                            currentStepIndex: nextIndex,
                            status: newStatus,
                            lastStepSentAt: now,
                            updatedAt: now
                        });
                        // Update contact activity
                        await db.collection('whatsapp_contacts').doc(assignment.phone).update({
                            last_activity_at: firestore_1.FieldValue.serverTimestamp()
                        });
                        await db.collection('qr_leads').doc(assignment.phone).update({
                            last_activity_at: firestore_1.FieldValue.serverTimestamp()
                        });
                    }
                }
                catch (error) {
                    console.error(`[DripScheduler] Failed to send step to ${assignment.phone}:`, error.message);
                    // Task 6: Simple retry/log
                    await db.collection('whatsapp_logs').add({
                        phone: assignment.phone,
                        type: 'drip_error',
                        error: error.message,
                        campaignId: assignment.campaignId,
                        stepIndex: currentStepIndex,
                        createdAt: now
                    });
                }
            }
        }
    }
    catch (error) {
        console.error('[DripScheduler] Critical Error:', error.message);
    }
    return null;
});
/**
 * Task 5: Helper to send WhatsApp template from Functions
 */
async function sendWhatsAppTemplateFunc(phone, name, templateName) {
    var _a, _b;
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!accessToken || !phoneNumberId) {
        throw new Error('WhatsApp API credentials missing in environment variables');
    }
    const endpoint = `https://graph.facebook.com/v22.0/${phoneNumberId}/messages`;
    // Format payload with {{1}} variable
    const payload = {
        messaging_product: 'whatsapp',
        to: phone,
        type: 'template',
        template: {
            name: templateName,
            language: { code: 'en' },
            components: [
                {
                    type: 'body',
                    parameters: [
                        { type: 'text', text: name || 'Traveler' }
                    ]
                }
            ]
        }
    };
    const response = await axios_1.default.post(endpoint, payload, {
        headers: { Authorization: `Bearer ${accessToken}` }
    });
    const messageId = (_b = (_a = response.data.messages) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.id;
    if (messageId) {
        // Log to whatsapp_messages for real-time tracking
        const now = firestore_1.FieldValue.serverTimestamp();
        await db.collection('whatsapp_messages').doc(messageId).set({
            phone: phone,
            name: name,
            messageId,
            status: 'sent',
            type: 'drip',
            template: templateName,
            createdAt: now,
            updatedAt: now
        });
    }
    return true;
}
//# sourceMappingURL=index.js.map
