import { dbHelper } from './services/firestoreHelper';
const dests = await dbHelper.getAll('destinations');
console.log(dests.slice(0, 10));
