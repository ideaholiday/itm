const admin = require('firebase-admin');

// Service account not needed if running in environment with credentials, 
// else use serviceAccountKey.json
if (!admin.apps.length) {
    admin.initializeApp({
        projectId: 'ideaholidaytourmaker'
    });
}

const db = admin.firestore();

async function createDrip() {
    console.log('--- Creating Welcome Drip Campaign ---');
    
    const dripId = 'welcome_drip';
    const dripData = {
        name: 'Welcome & Follow-up Drip',
        steps: [
            { day: 0, template: 'satte_followup' },
            { day: 1, template: 'satte_followup' },
            { day: 3, template: 'satte_followup' },
            { day: 5, template: 'satte_followup' }
        ],
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('drip_campaigns').doc(dripId).set(dripData);
    console.log('Successfully created welcome_drip campaign.');
    process.exit(0);
}

createDrip().catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
