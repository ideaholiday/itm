
import { db } from './firebase-admin';

async function readRecentSearches() {
    try {
        console.log("Reading recent hotel searches...");
        const snapshot = await db.collection('hotel_searches')
            .orderBy('timestamp', 'desc')
            .limit(1)
            .get();

        if (snapshot.empty) {
            console.log("No searches found.");
            return;
        }

        snapshot.forEach(doc => {
            const data = doc.data();
            console.log("DOC ID:", doc.id);
            console.log("TraceId:", data.traceId);
            if (data.hotels && data.hotels.length > 0) {
                console.log("First Hotel Data Sample:", JSON.stringify(data.hotels[0], null, 2));
            } else {
                console.log("No hotels in this search.");
            }
        });
    } catch (err) {
        console.error("Error reading Firestore:", err);
    }
}

readRecentSearches();
