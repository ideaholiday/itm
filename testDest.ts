import { adminService } from './services/adminService';
import { dbHelper } from './services/firestoreHelper';
async function run() {
  const dests = await dbHelper.getAll('destinations');
  console.log(JSON.stringify(dests.slice(0, 5), null, 2));
}
run();
