const admin = require('firebase-admin');
const path = require('path');

admin.initializeApp({
  credential: admin.credential.cert(
    require(path.resolve(__dirname, '../firebaseServiceAccountKey.json'))
  ),
  databaseURL: process.env.FIREBASE_DATABASE_URL
});

const db = admin.database();

async function addBannedFieldToUsers() {
  const usersSnap = await db.ref('users').once('value');
  const updates = {};
  usersSnap.forEach(child => {
    const user = child.val();
    if (user.banned === undefined) updates[`users/${user.id}/banned`] = false;
  });
  if (Object.keys(updates).length > 0) {
    await db.ref().update(updates);
    console.log('Eksik banned alanları eklendi.');
  } else {
    console.log('Tüm kullanıcılar için banned alanı mevcut.');
  }
}

async function addSampleMembersToCommunities() {
  const commSnap = await db.ref('communities').once('value');
  const usersSnap = await db.ref('users').once('value');
  const users = usersSnap.val();
  const userIds = Object.keys(users);
  const updates = {};
  commSnap.forEach(commChild => {
    const comm = commChild.val();
    const commId = comm.id;
    const membersSnap = db.ref(`community_members/${commId}`);
    // Owner zaten var, örnek moderatör ve üye ekle
    const ownerId = comm.ownerId;
    // Moderatör olarak farklı bir user ekle (owner değil)
    const modId = userIds.find(uid => uid !== ownerId);
    if (modId) updates[`community_members/${commId}/${modId}`] = { role: 'moderator', joinedAt: Date.now() };
    // Üye olarak farklı bir user ekle (owner/moderator değil)
    const memberId = userIds.find(uid => uid !== ownerId && uid !== modId);
    if (memberId) updates[`community_members/${commId}/${memberId}`] = { role: 'member', joinedAt: Date.now() };
  });
  if (Object.keys(updates).length > 0) {
    await db.ref().update(updates);
    console.log('Her topluluğa örnek moderatör ve üye eklendi.');
  } else {
    console.log('Tüm topluluklarda yeterli üye var.');
  }
}

async function fixMessageAuthorIds() {
  const chatsSnap = await db.ref('chats').once('value');
  const usersSnap = await db.ref('users').once('value');
  const users = usersSnap.val();
  const emailToUid = {};
  Object.values(users).forEach(u => { emailToUid[u.email] = u.id; });
  const updates = {};
  chatsSnap.forEach(chatChild => {
    const chatId = chatChild.key;
    const messages = chatChild.val().messages || {};
    Object.entries(messages).forEach(([msgId, msg]) => {
      if (msg.senderId && msg.senderId.includes('@')) {
        // E-posta ise UID ile değiştir
        const uid = emailToUid[msg.senderId];
        if (uid) updates[`chats/${chatId}/messages/${msgId}/senderId`] = uid;
      }
      if (msg.authorId && msg.authorId.includes('@')) {
        const uid = emailToUid[msg.authorId];
        if (uid) updates[`chats/${chatId}/messages/${msgId}/authorId`] = uid;
      }
    });
  });
  if (Object.keys(updates).length > 0) {
    await db.ref().update(updates);
    console.log('Mesajlarda UID tutarlılığı sağlandı.');
  } else {
    console.log('Tüm mesajlarda UID tutarlılığı mevcut.');
  }
}

(async () => {
  await addBannedFieldToUsers();
  await addSampleMembersToCommunities();
  await fixMessageAuthorIds();
  process.exit();
})(); 