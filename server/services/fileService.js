const admin = require('firebase-admin');
const db = admin.database();

// Dosya kaydı ekle
async function addFile({ url, name, uploaderId, uploaderEmail, roomId, communityId }) {
  const fileRef = db.ref('files').push();
  const file = {
    id: fileRef.key,
    url,
    name,
    uploaderId,
    uploaderEmail,
    roomId: roomId || null,
    communityId: communityId || null,
    createdAt: Date.now(),
    deleted: false
  };
  await fileRef.set(file);
  return file;
}

// Dosyaları listele (isteğe bağlı filtrelerle)
async function getFiles({ roomId, communityId, includeDeleted = false } = {}) {
  const snapshot = await db.ref('files').once('value');
  if (!snapshot.exists()) return [];
  let files = Object.values(snapshot.val());
  if (roomId) files = files.filter(f => f.roomId === roomId);
  if (communityId) files = files.filter(f => f.communityId === communityId);
  if (!includeDeleted) files = files.filter(f => !f.deleted);
  return files;
}

// Dosyayı soft delete ile sil
async function softDeleteFile(fileId) {
  await db.ref(`files/${fileId}/deleted`).set(true);
}

// Dosyayı geri al (soft delete kaldır)
async function restoreFile(fileId) {
  await db.ref(`files/${fileId}/deleted`).set(false);
}

module.exports = { addFile, getFiles, softDeleteFile, restoreFile }; 