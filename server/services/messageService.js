const admin = require('firebase-admin');
const db = admin.database();

async function sendMessage({ roomId, senderId, sender, text }) {
  const msgRef = db.ref(`chats/${roomId}/messages`).push();
  const message = {
    id: msgRef.key,
    senderId,
    sender,
    text,
    createdAt: Date.now(),
    deleted: false
  };
  await msgRef.set(message);
  return message;
}

async function getMessages(roomId, limit = 100) {
  const snapshot = await db.ref(`chats/${roomId}/messages`).orderByChild('createdAt').limitToLast(limit).once('value');
  if (!snapshot.exists()) return [];
  // Sadece silinmemiş mesajları döndür
  return Object.values(snapshot.val()).filter(msg => !msg.deleted);
}

// Mesajı soft delete ile sil
async function softDeleteMessage(roomId, messageId) {
  await db.ref(`chats/${roomId}/messages/${messageId}/deleted`).set(true);
}

// Tüm mesajları listele (isteğe bağlı silinenler dahil)
async function getAllMessages({ includeDeleted = false } = {}) {
  const snapshot = await db.ref('chats').once('value');
  if (!snapshot.exists()) return [];
  const chats = snapshot.val();
  let allMessages = [];
  for (const roomId in chats) {
    const messages = chats[roomId].messages || {};
    for (const msgId in messages) {
      const msg = messages[msgId];
      if (includeDeleted || !msg.deleted) {
        allMessages.push({ ...msg, roomId });
      }
    }
  }
  return allMessages;
}

// Mesajı geri al (soft delete kaldır)
async function restoreMessage(roomId, messageId) {
  await db.ref(`chats/${roomId}/messages/${messageId}/deleted`).set(false);
}

// İki kullanıcı arasındaki konuşma id'si (sıralı)
function getConversationId(userId1, userId2) {
  return [userId1, userId2].sort().join('_');
}

// Mesajları getir
async function getDirectMessages(userId, otherUserId) {
  const conversationId = getConversationId(userId, otherUserId);
  const snapshot = await admin.database().ref(`messages/${conversationId}`).once('value');
  const messages = [];
  snapshot.forEach(child => {
    messages.push({ id: child.key, ...child.val() });
  });
  return messages;
}

// Mesaj gönder
async function sendDirectMessage(userId, otherUserId, text) {
  const conversationId = getConversationId(userId, otherUserId);
  const message = {
    from: userId,
    to: otherUserId,
    text,
    createdAt: Date.now()
  };
  const ref = await admin.database().ref(`messages/${conversationId}`).push(message);
  return { id: ref.key, ...message };
}

module.exports = { sendMessage, getMessages, softDeleteMessage, getAllMessages, restoreMessage, getDirectMessages, sendDirectMessage }; 