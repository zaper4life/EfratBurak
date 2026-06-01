const path = require('path');
const admin = require(path.join(__dirname, '../firebase/functions/node_modules/firebase-admin'));

const uid = process.argv[2];
if (!uid) {
  console.error('Usage: node scripts/make-admin.js <UID>');
  process.exit(1);
}

const serviceAccountPath = process.argv[3] ?? path.join(__dirname, 'service-account.json');

admin.initializeApp({
  credential: admin.credential.cert(require(serviceAccountPath)),
});

admin.auth()
  .setCustomUserClaims(uid, { role: 'admin' })
  .then(() => {
    console.log(`✓ Admin claim set for UID: ${uid}`);
    console.log('  Sign out and sign back in on the web dashboard for the claim to take effect.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('✗ Failed:', err.message);
    process.exit(1);
  });
