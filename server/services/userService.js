const admin = require('firebase-admin');
const db = admin.database();
const { v4: uuidv4 } = require('uuid');

async function createUser(user) {
  try {
    user.status = user.status || 'active';
    console.log('createUser çağrıldı:', user);
    await db.ref(`users/${user.id}`).set(user);
    console.log('Kullanıcı başarıyla kaydedildi:', user.email);
  } catch (err) {
    console.error('Kullanıcı kaydedilemedi:', err);
    throw err;
  }
}

async function getUserById(id) {
  const snapshot = await db.ref(`users/${id}`).once('value');
  return snapshot.exists() ? snapshot.val() : null;
}

async function getUserByEmail(email) {
  const snapshot = await db.ref('users').orderByChild('email').equalTo(email).once('value');
  if (!snapshot.exists()) return null;
  const users = snapshot.val();
  return Object.values(users)[0];
}

async function updateUser(id, updates) {
  try {
    await db.ref(`users/${id}`).update(updates);
    console.log('Kullanıcı güncellendi:', id, updates);
  } catch (err) {
    console.error('Kullanıcı güncellenemedi:', err);
    throw err;
  }
}

async function getUserByRefreshToken(refreshToken) {
  const snapshot = await db.ref('users').orderByChild('refreshToken').equalTo(refreshToken).once('value');
  if (!snapshot.exists()) return null;
  const users = snapshot.val();
  return Object.values(users)[0];
}

async function getAllUsers(onlyActive = true) {
  const snapshot = await db.ref('users').once('value');
  if (!snapshot.exists()) return [];
  const users = snapshot.val();
  if (onlyActive) {
    return Object.values(users).filter(u => !u.status || u.status === 'active');
  }
  return Object.values(users);
}

async function deleteUser(id) {
  try {
    await db.ref(`users/${id}`).remove();
    console.log('Kullanıcı silindi:', id);
  } catch (err) {
    console.error('Kullanıcı silinemedi:', err);
    throw err;
  }
}

async function addUserLog(userId, action, meta = {}) {
  const logId = uuidv4();
  const log = {
    id: logId,
    userId,
    action,
    meta,
    timestamp: Date.now()
  };
  await db.ref(`user_activity_logs/${userId}/${logId}`).set(log);
}

async function getUserLogs(userId, limit = 50) {
  const snapshot = await db.ref(`user_activity_logs/${userId}`).orderByChild('timestamp').limitToLast(limit).once('value');
  if (!snapshot.exists()) return [];
  const logs = Object.values(snapshot.val());
  // En yeni en üstte
  return logs.sort((a, b) => b.timestamp - a.timestamp);
}

// Sistem ayarlarını getir
async function getSettings() {
  const snapshot = await db.ref('system/settings').once('value');
  return snapshot.exists() ? snapshot.val() : {};
}

// Bakım modunu aç/kapat
async function setMaintenanceMode(enabled) {
  await db.ref('system/settings/maintenance').set(!!enabled);
}

// Bakım modu aktif mi?
async function isMaintenanceMode() {
  const snapshot = await db.ref('system/settings/maintenance').once('value');
  return !!snapshot.val();
}

// Sistem genel duyurusu ekle
async function addSystemAnnouncement({ title, content, createdBy }) {
  const annRef = db.ref('system/announcements').push();
  const announcement = {
    id: annRef.key,
    title,
    content,
    createdBy,
    createdAt: Date.now(),
    deleted: false
  };
  await annRef.set(announcement);
  return announcement;
}

// Sistem genel duyurularını listele (isteğe bağlı silinenler dahil)
async function getSystemAnnouncements(includeDeleted = false) {
  const snapshot = await db.ref('system/announcements').once('value');
  if (!snapshot.exists()) return [];
  let anns = Object.values(snapshot.val());
  if (!includeDeleted) anns = anns.filter(a => !a.deleted);
  return anns;
}

// Sistem genel duyurusunu soft delete ile sil
async function softDeleteSystemAnnouncement(announcementId) {
  await db.ref(`system/announcements/${announcementId}/deleted`).set(true);
}

// Sistem genel duyurusunu güncelle
async function updateSystemAnnouncement(announcementId, updates) {
  await db.ref(`system/announcements/${announcementId}`).update(updates);
}

module.exports = { createUser, getUserById, getUserByEmail, updateUser, getUserByRefreshToken, getAllUsers, deleteUser, addUserLog, getUserLogs, getSettings, setMaintenanceMode, isMaintenanceMode, addSystemAnnouncement, getSystemAnnouncements, softDeleteSystemAnnouncement, updateSystemAnnouncement }; 