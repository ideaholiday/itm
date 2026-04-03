
const admin = require('firebase-admin');

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();

async function checkLeads() {
    console.log('--- Checking QR Leads ---');
    const snap = await db.collection('qr_leads').orderBy('timestamp', 'desc').limit(5).get();
    console.log(`Found ${snap.size} recent leads.`);
    snap.forEach(doc => {
        console.log(`ID: ${doc.id}, Data:`, JSON.stringify(doc.data()));
    });

    console.log('--- Checking Recent Contacts ---');
    const contactsSnap = await db.collection('whatsapp_contacts').orderBy('updatedAt', 'desc').limit(5).get();
    console.log(`Found ${contactsSnap.size} recent contacts.`);
    contactsSnap.forEach(doc => {
        console.log(`ID: ${doc.id}, Data:`, JSON.stringify(doc.data()));
    });
}

checkLeads().catch(console.error);
