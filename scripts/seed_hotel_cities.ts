import admin from 'firebase-admin';

if (!admin.apps.length) {
    admin.initializeApp({
        projectId: 'ideaholidaytourmaker'
    });
}
const db = admin.firestore();

const POPULAR_CITIES = [
    { id: '130443', name: 'Delhi', countryCode: 'IN' },
    { id: '105158', name: 'Amritsar', countryCode: 'IN' },
    { id: '102361', name: 'Agra', countryCode: 'IN' },
    { id: '107446', name: 'Bangalore', countryCode: 'IN' },
    { id: '111666', name: 'Chennai', countryCode: 'IN' },
    { id: '115936', name: 'Hyderabad', countryCode: 'IN' },
    { id: '118921', name: 'Jaipur', countryCode: 'IN' },
    { id: '124003', name: 'Mumbai', countryCode: 'IN' },
    { id: '127712', name: 'Pune', countryCode: 'IN' },
    { id: '113031', name: 'Dehradun', countryCode: 'IN' },
    { id: '115456', name: 'Haridwar', countryCode: 'IN' },
    { id: '130761', name: 'Rishikesh', countryCode: 'IN' },
    { id: '124976', name: 'Nainital', countryCode: 'IN' },
    { id: '124376', name: 'Mussoorie', countryCode: 'IN' }
];

async function seedCities() {
    console.log('Seeding popular cities...');
    const batch = db.batch();
    
    POPULAR_CITIES.forEach(city => {
        const cityRef = db.collection('hotel_cities').doc(city.id);
        batch.set(cityRef, {
            ...city,
            nameLower: city.name.toLowerCase(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
    });
    
    await batch.commit();
    console.log('Seeding completed.');
}

seedCities().catch(console.error);
