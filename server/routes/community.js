const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/role');
const communityService = require('../services/communityService');
const userService = require('../services/userService');
const { addUserLog } = require('../services/userService');

// Topluluk bazında moderatörlük kontrolü
function requireCommunityRole(roles) {
  return async (req, res, next) => {
    const communityId = req.params.id || req.body.communityId;
    if (!communityId) return res.status(400).json({ error: 'Topluluk ID gerekli' });
    const userId = req.user.id;
    const member = await communityService.getCommunityMember(communityId, userId);
    if (!member || !roles.includes(member.role)) {
      return res.status(403).json({ error: 'Bu toplulukta yetkiniz yok.' });
    }
    next();
  };
}

// Topluluk oluştur
router.post('/', auth, requireRole('admin', 'owner'), async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Topluluk adı gerekli' });
  try {
    const community = await communityService.createCommunity({ name, description, ownerId: req.user.id });
    res.status(201).json(community);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toplulukları listele (kullanıcının üye olduğu)
router.get('/', auth, async (req, res) => {
  try {
    const communities = await communityService.getCommunitiesByUser(req.user.id);
    res.json(communities);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Tüm toplulukları listele
router.get('/all', auth, async (req, res) => {
  try {
    const communities = await communityService.getAllCommunities();
    res.json(communities);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Topluluğu sil
router.delete('/:id', auth, async (req, res) => {
  const communityId = req.params.id;
  try {
    await communityService.deleteCommunity(communityId);
    res.json({ message: 'Topluluk silindi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Topluluk üyelerini ve rollerini listele
router.get('/:id/members', auth, async (req, res) => {
  const communityId = req.params.id;
  try {
    const members = await communityService.getCommunityMembers(communityId);
    res.json(members);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Topluluk üyelerini detaylı (ad, email, rol) döndür
router.get('/:id/members/details', auth, async (req, res) => {
  const communityId = req.params.id;
  try {
    const members = await communityService.getCommunityMembersWithUserInfo(communityId);
    res.json(members);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Üye rolünü değiştir
router.patch('/:id/members/:userId/role', auth, async (req, res) => {
  const communityId = req.params.id;
  const userId = req.params.userId;
  const { role } = req.body;
  if (!role) return res.status(400).json({ error: 'Rol gerekli' });
  try {
    await communityService.setMemberRole(communityId, userId, role);
    res.json({ message: 'Rol güncellendi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Üyeyi topluluktan çıkar
router.post('/:id/members/:userId/remove', auth, async (req, res) => {
  const communityId = req.params.id;
  const userId = req.params.userId;
  try {
    await communityService.removeMember(communityId, userId);
    res.json({ message: 'Üye topluluktan çıkarıldı' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Topluluk üyesini topluluktan banla (çıkar) (owner/moderator)
router.post('/:id/members/:userId/ban', auth, requireRole('owner', 'moderator'), async (req, res) => {
  const communityId = req.params.id;
  const userId = req.params.userId;
  try {
    await communityService.removeMember(communityId, userId);
    res.json({ message: 'Üye topluluktan banlandı/çıkarıldı' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Topluluk sohbet mesajı sil (admin/owner/moderator)
router.delete('/:id/messages/:messageId', auth, requireRole('admin', 'owner', 'moderator'), async (req, res) => {
  const communityId = req.params.id;
  const messageId = req.params.messageId;
  try {
    await communityService.deleteCommunityMessage(communityId, messageId);
    res.json({ message: 'Mesaj silindi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Topluluk sohbet mesajı düzenle (admin/owner/moderator)
router.patch('/:id/messages/:messageId', auth, requireRole('admin', 'owner', 'moderator'), async (req, res) => {
  const communityId = req.params.id;
  const messageId = req.params.messageId;
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Mesaj metni gerekli' });
  try {
    await communityService.editCommunityMessage(communityId, messageId, text);
    res.json({ message: 'Mesaj güncellendi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Topluluk sohbetine mesaj ekle (üye olan herkes)
router.post('/:id/messages', auth, async (req, res) => {
  const communityId = req.params.id;
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Mesaj metni gerekli' });
  try {
    // Kullanıcı topluluğun üyesi mi kontrol et
    const member = await communityService.getCommunityMember(communityId, req.user.id);
    if (!member) return res.status(403).json({ error: 'Bu topluluğun üyesi değilsiniz.' });
    const message = await communityService.addCommunityMessage(communityId, req.user.id, text, req.user.name || req.user.email);
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Topluluk sohbet mesajlarını listele (herkes erişebilir)
router.get('/messages/:communityId', auth, async (req, res) => {
  const { communityId } = req.params;
  try {
    const messages = await communityService.getCommunityMessages(communityId);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Mesajlar listelenemedi: ' + err.message });
  }
});

// Topluluk bilgilerini güncelle
router.patch('/:id', auth, requireCommunityRole(['owner', 'admin', 'moderator']), async (req, res) => {
  const communityId = req.params.id;
  const updates = req.body;
  try {
    await communityService.updateCommunity(communityId, updates);
    await addUserLog(req.user.id, 'community-update', { communityId, updates });
    res.json({ message: 'Topluluk güncellendi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Topluluğa katıl
router.post('/join/:id', auth, async (req, res) => {
  const communityId = req.params.id;
  // Kullanıcıyı bul
  const user = await require('../services/userService').getUserById(req.user.id);
  if (!user.emailVerified) {
    return res.status(403).json({ error: 'E-posta doğrulanmadı. Katılamazsınız.' });
  }
  try {
    await communityService.joinCommunity(communityId, req.user.id);
    res.json({ message: 'Topluluğa katıldınız' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Topluluktan ayrıl
router.post('/leave/:id', auth, async (req, res) => {
  const communityId = req.params.id;
  try {
    await communityService.leaveCommunity(communityId, req.user.id);
    res.json({ message: 'Topluluktan ayrıldınız' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Topluluğa üye davet et (owner/moderator/admin)
router.post('/:id/invite', auth, requireCommunityRole(['owner', 'moderator', 'admin']), async (req, res, next) => {
  try {
    const communityId = req.params.id;
    const { inviteeEmail, userId, role } = req.body;
    let invitee;
    if (inviteeEmail) {
      invitee = await userService.getUserByEmail(inviteeEmail);
      if (!invitee) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    } else if (userId) {
      invitee = await userService.getUserById(userId);
      if (!invitee) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    } else {
      return res.status(400).json({ error: 'Davet edilecek kullanıcı bilgisi eksik' });
    }
    await communityService.addMember(communityId, invitee.id, role || 'member');
    res.json({ message: `${invitee.email} topluluğa eklendi` });
  } catch (err) {
    next(err);
  }
});

// Topluluk duyurusu ekle
router.post('/:id/announcement', auth, requireCommunityRole(['owner', 'admin', 'moderator']), async (req, res) => {
  const communityId = req.params.id;
  const { title, content } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Başlık ve içerik gerekli.' });
  try {
    const announcement = await communityService.addAnnouncement(communityId, {
      title,
      content,
      createdBy: req.user.id
    });
    res.status(201).json(announcement);
  } catch (err) {
    res.status(500).json({ error: 'Duyuru eklenemedi: ' + err.message });
  }
});

// Topluluk duyurularını listele
router.get('/:id/announcements', auth, async (req, res) => {
  const communityId = req.params.id;
  const { includeDeleted } = req.query;
  try {
    const anns = await communityService.getAnnouncements(communityId, includeDeleted === 'true');
    res.json(anns);
  } catch (err) {
    res.status(500).json({ error: 'Duyurular listelenemedi: ' + err.message });
  }
});

// Topluluk duyurusunu sil (soft delete)
router.delete('/:id/announcement/:announcementId', auth, requireCommunityRole(['owner', 'admin', 'moderator']), async (req, res) => {
  const { id, announcementId } = req.params;
  try {
    await communityService.softDeleteAnnouncement(id, announcementId);
    res.json({ message: 'Duyuru başarıyla silindi.' });
  } catch (err) {
    res.status(500).json({ error: 'Duyuru silinemedi: ' + err.message });
  }
});

// Topluluk duyurusunu güncelle
router.patch('/:id/announcement/:announcementId', auth, requireCommunityRole(['owner', 'admin', 'moderator']), async (req, res) => {
  const { id, announcementId } = req.params;
  const updates = req.body;
  try {
    await communityService.updateAnnouncement(id, announcementId, updates);
    res.json({ message: 'Duyuru başarıyla güncellendi.' });
  } catch (err) {
    res.status(500).json({ error: 'Duyuru güncellenemedi: ' + err.message });
  }
});

module.exports = router;
module.exports.requireCommunityRole = requireCommunityRole; 