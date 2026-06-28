/**
 * One-time cleanup: deletes reminders whose assignment or exercise no longer exists.
 *
 * Usage:
 *   node scripts/cleanup-orphan-reminders.js
 *
 * The script uses scripts/service-account.json for admin credentials (same as make-admin.js).
 * Pass a different path as the first argument if needed:
 *   node scripts/cleanup-orphan-reminders.js path/to/service-account.json
 */

const path = require('path');
const admin = require(path.join(__dirname, '../firebase/functions/node_modules/firebase-admin'));

const serviceAccountPath = process.argv[2] ?? path.join(__dirname, 'service-account.json');

admin.initializeApp({
  credential: admin.credential.cert(require(serviceAccountPath)),
});

const db = admin.firestore();

async function main() {
  console.log('Fetching reminders, assignments, and exercises...');

  const [remindersSnap, assignmentsSnap, exercisesSnap] = await Promise.all([
    db.collection('reminders').get(),
    db.collection('assignments').get(),
    db.collection('exercises').get(),
  ]);

  const assignmentIds = new Set(assignmentsSnap.docs.map((d) => d.id));
  const exerciseIds = new Set(exercisesSnap.docs.map((d) => d.id));

  const orphans = remindersSnap.docs.filter((doc) => {
    const { assignmentId, exerciseId } = doc.data();
    return !assignmentIds.has(assignmentId) || !exerciseIds.has(exerciseId);
  });

  if (orphans.length === 0) {
    console.log('✓ No orphaned reminders found. Nothing to delete.');
    process.exit(0);
  }

  console.log(`Found ${orphans.length} orphaned reminder(s):`);
  orphans.forEach((doc) => {
    const { patientId, exerciseName, assignmentId, exerciseId } = doc.data();
    const reason = !assignmentIds.has(assignmentId) ? 'assignment missing' : 'exercise missing';
    console.log(`  • [${doc.id}] patient=${patientId}, exercise="${exerciseName}" (${reason})`);
  });

  console.log('\nDeleting...');
  await Promise.all(orphans.map((doc) => doc.ref.delete()));
  console.log(`✓ Deleted ${orphans.length} orphaned reminder(s).`);
  process.exit(0);
}

main().catch((err) => {
  console.error('✗ Error:', err.message);
  process.exit(1);
});
