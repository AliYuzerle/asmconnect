const admin = require('firebase-admin');
const path = require('path');

// Firebase Admin başlat
admin.initializeApp({
  credential: admin.credential.cert(
    require(path.resolve(__dirname, '../firebaseServiceAccountKey.json'))
  ),
  databaseURL: process.env.FIREBASE_DATABASE_URL
});

const db = admin.database();

async function migrateUsers() {
  const usersSnap = await db.ref('users').once('value');
  const updates = {};
  usersSnap.forEach(child => {
    const user = child.val();
    if (!user.role) updates[`users/${user.id}/role`] = 'user';
    if (user.emailVerified === undefined) updates[`users/${user.id}/emailVerified`] = false;
  });
  if (Object.keys(updates).length > 0) {
    await db.ref().update(updates);
    console.log('Kullanıcılar güncellendi.');
  } else {
    console.log('Kullanıcılar zaten güncel.');
  }
}

async function migrateCommunities() {
  const commSnap = await db.ref('communities').once('value');
  const updates = {};
  commSnap.forEach(child => {
    const comm = child.val();
    if (!comm.ownerId) updates[`communities/${comm.id}/ownerId`] = 'ownerIdEkleyin';
  });
  if (Object.keys(updates).length > 0) {
    await db.ref().update(updates);
    console.log('Topluluklar güncellendi.');
  } else {
    console.log('Topluluklar zaten güncel.');
  }
}

async function migrateCommunityMembers() {
  const cmSnap = await db.ref('community_members').once('value');
  const updates = {};
  cmSnap.forEach(comm => {
    comm.forEach(member => {
      const m = member.val();
      if (!m.role) updates[`community_members/${comm.key}/${member.key}/role`] = 'member';
      if (!m.joinedAt) updates[`community_members/${comm.key}/${member.key}/joinedAt`] = Date.now();
    });
  });
  if (Object.keys(updates).length > 0) {
    await db.ref().update(updates);
    console.log('Topluluk üyeleri güncellendi.');
  } else {
    console.log('Topluluk üyeleri zaten güncel.');
  }
}

(async () => {
  await migrateUsers();
  await migrateCommunities();
  await migrateCommunityMembers();
  process.exit();
})(); 