const admin = require('firebase-admin');
const db = admin.database();
const userService = require('./userService');

async function createCommunity({ name, description, ownerId }) {
  const communityRef = db.ref('communities').push();
  const id = communityRef.key;
  const community = { id, name, description, ownerId, createdAt: Date.now() };
  await communityRef.set(community);
  // Kurucunun global rolünü kontrol et
  const ownerUser = await userService.getUserById(ownerId);
  const ownerRole = ownerUser && ownerUser.role === 'admin' ? 'admin' : 'owner';
  await db.ref(`community_members/${id}/${ownerId}`).set({ role: ownerRole, joinedAt: Date.now() });
  return community;
}

async function getCommunitiesByUser(userId) {
  const snapshot = await db.ref('community_members').once('value');
  if (!snapshot.exists()) return [];
  const memberships = snapshot.val();
  const userCommunities = [];
  for (const communityId in memberships) {
    if (memberships[communityId][userId]) {
      const commSnap = await db.ref(`communities/${communityId}`).once('value');
      if (commSnap.exists()) userCommunities.push(commSnap.val());
    }
  }
  return userCommunities;
}

async function joinCommunity(communityId, userId) {
  // Kullanıcının global rolünü kontrol et
  const user = await userService.getUserById(userId);
  const role = user && user.role === 'admin' ? 'admin' : 'member';
  await db.ref(`community_members/${communityId}/${userId}`).set({ role, joinedAt: Date.now() });
}

async function leaveCommunity(communityId, userId) {
  await db.ref(`community_members/${communityId}/${userId}`).remove();
}

async function removeMember(communityId, userId) {
  await db.ref(`community_members/${communityId}/${userId}`).remove();
}

async function getAllCommunities() {
  const snapshot = await db.ref('communities').once('value');
  if (!snapshot.exists()) return [];
  const communities = snapshot.val();
  return Object.values(communities);
}

async function getCommunityMembers(communityId) {
  const snapshot = await db.ref(`community_members/${communityId}`).once('value');
  if (!snapshot.exists()) return [];
  const members = snapshot.val();
  // Dönüş: [{ userId, role, joinedAt }]
  return Object.entries(members).map(([userId, data]) => ({ userId, ...data }));
}

async function getCommunityMembersWithUserInfo(communityId) {
  const snapshot = await db.ref(`community_members/${communityId}`).once('value');
  if (!snapshot.exists()) return [];
  const members = snapshot.val();
  const result = [];
  for (const userId of Object.keys(members)) {
    const user = await userService.getUserById(userId);
    if (user) {
      result.push({
        userId,
        displayName: user.displayName,
        email: user.email,
        role: members[userId].role,
        joinedAt: members[userId].joinedAt
      });
    }
  }
  return result;
}

async function setMemberRole(communityId, userId, role) {
  await db.ref(`community_members/${communityId}/${userId}/role`).set(role);
}

async function deleteCommunity(communityId) {
  await db.ref(`communities/${communityId}`).remove();
  await db.ref(`community_members/${communityId}`).remove();
}

async function updateCommunity(communityId, updates) {
  await db.ref(`communities/${communityId}`).update(updates);
}

// Topluluk sohbet mesajı sil
async function deleteCommunityMessage(communityId, messageId) {
  await db.ref(`community_messages/${communityId}/${messageId}`).remove();
}

// Topluluk sohbet mesajı düzenle
async function editCommunityMessage(communityId, messageId, text) {
  await db.ref(`community_messages/${communityId}/${messageId}/text`).set(text);
}

// Topluluk üyesi getir (rol için)
async function getCommunityMember(communityId, userId) {
  const snapshot = await db.ref(`community_members/${communityId}/${userId}`).once('value');
  return snapshot.exists() ? { userId, ...snapshot.val() } : null;
}

// Topluluğa üye ekle (davet)
async function addMember(communityId, userId, role = 'member') {
  // Kullanıcının global rolünü kontrol et
  const user = await userService.getUserById(userId);
  const finalRole = user && user.role === 'admin' ? 'admin' : role;
  await db.ref(`community_members/${communityId}/${userId}`).set({ role: finalRole, joinedAt: Date.now() });
}

// Topluluk duyurusu ekle
async function addAnnouncement(communityId, { title, content, createdBy }) {
  const annRef = db.ref(`announcements/${communityId}`).push();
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

// Topluluk duyurularını listele (isteğe bağlı silinenler dahil)
async function getAnnouncements(communityId, includeDeleted = false) {
  const snapshot = await db.ref(`announcements/${communityId}`).once('value');
  if (!snapshot.exists()) return [];
  let anns = Object.values(snapshot.val());
  if (!includeDeleted) anns = anns.filter(a => !a.deleted);
  return anns;
}

// Topluluk duyurusunu soft delete ile sil
async function softDeleteAnnouncement(communityId, announcementId) {
  await db.ref(`announcements/${communityId}/${announcementId}/deleted`).set(true);
}

// Topluluk duyurusunu güncelle
async function updateAnnouncement(communityId, announcementId, updates) {
  await db.ref(`announcements/${communityId}/${announcementId}`).update(updates);
}

// Topluluk sohbet mesajlarını getir (isteğe bağlı silinenler dahil)
async function getCommunityMessages(communityId) {
  const snapshot = await admin.database().ref(`communityMessages/${communityId}`).once('value');
  const messages = [];
  snapshot.forEach(child => {
    messages.push({ id: child.key, ...child.val() });
  });
  return messages;
}

async function addCommunityMessage(communityId, userId, text, senderName) {
  const message = {
    userId,
    senderName,
    text,
    createdAt: Date.now()
  };
  const ref = await admin.database().ref(`communityMessages/${communityId}`).push(message);
  return { id: ref.key, ...message };
}

module.exports = {
  createCommunity,
  getCommunitiesByUser,
  joinCommunity,
  leaveCommunity,
  getAllCommunities,
  getCommunityMembers,
  getCommunityMembersWithUserInfo,
  setMemberRole,
  removeMember,
  deleteCommunity,
  updateCommunity,
  deleteCommunityMessage,
  editCommunityMessage,
  getCommunityMember,
  addMember,
  addAnnouncement,
  getAnnouncements,
  softDeleteAnnouncement,
  updateAnnouncement,
  getCommunityMessages,
  addCommunityMessage
}; 