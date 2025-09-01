const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const messageService = require('../services/messageService');
const requireRole = require('../middleware/role');
const fileService = require('../services/fileService');

// Mesaj gönder
router.post('/:roomId', auth, async (req, res) => {
  const { text } = req.body;
  const { roomId } = req.params;
  if (!text) return res.status(400).json({ error: 'Mesaj boş olamaz' });
  try {
    const message = await messageService.sendMessage({
      roomId,
      senderId: req.user.id,
      sender: req.user.email,
      text
    });
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mesaj geçmişi al
router.get('/:roomId', auth, async (req, res) => {
  const { roomId } = req.params;
  try {
    const messages = await messageService.getMessages(roomId);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mesajı soft delete ile sil (admin/moderatör)
router.delete('/:roomId/:messageId', auth, requireRole('admin', 'moderator'), async (req, res) => {
  const { roomId, messageId } = req.params;
  try {
    await messageService.softDeleteMessage(roomId, messageId);
    res.json({ message: 'Mesaj başarıyla silindi.' });
  } catch (err) {
    res.status(500).json({ error: 'Mesaj silinirken bir hata oluştu: ' + err.message });
  }
});

// Dosya yükleme kaydı ekle
router.post('/file', auth, async (req, res) => {
  const { url, name, roomId, communityId } = req.body;
  if (!url || !name) return res.status(400).json({ error: 'Dosya url ve adı gerekli.' });
  try {
    const file = await fileService.addFile({
      url,
      name,
      uploaderId: req.user.id,
      uploaderEmail: req.user.email,
      roomId,
      communityId
    });
    res.status(201).json(file);
  } catch (err) {
    res.status(500).json({ error: 'Dosya kaydedilemedi: ' + err.message });
  }
});

// Dosya sil (soft delete, admin/moderatör)
router.delete('/file/:fileId', auth, requireRole('admin', 'moderator'), async (req, res) => {
  const { fileId } = req.params;
  try {
    await fileService.softDeleteFile(fileId);
    res.json({ message: 'Dosya başarıyla silindi.' });
  } catch (err) {
    res.status(500).json({ error: 'Dosya silinirken bir hata oluştu: ' + err.message });
  }
});

// Dosyaları listele (admin/moderatör)
router.get('/files', auth, requireRole('admin', 'moderator'), async (req, res) => {
  const { roomId, communityId, includeDeleted } = req.query;
  try {
    const files = await fileService.getFiles({
      roomId: roomId || undefined,
      communityId: communityId || undefined,
      includeDeleted: includeDeleted === 'true'
    });
    res.json(files);
  } catch (err) {
    res.status(500).json({ error: 'Dosyalar listelenemedi: ' + err.message });
  }
});

// Dosyayı geri al (soft delete kaldır, admin/moderatör)
router.post('/file/:fileId/restore', auth, requireRole('admin', 'moderator'), async (req, res) => {
  const { fileId } = req.params;
  try {
    await fileService.restoreFile(fileId);
    res.json({ message: 'Dosya başarıyla geri alındı.' });
  } catch (err) {
    res.status(500).json({ error: 'Dosya geri alınırken bir hata oluştu: ' + err.message });
  }
});

// Tüm mesajları listele (admin/moderatör)
router.get('/all-messages', auth, requireRole('admin', 'moderator'), async (req, res) => {
  const { includeDeleted } = req.query;
  try {
    const messages = await messageService.getAllMessages({ includeDeleted: includeDeleted === 'true' });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Mesajlar listelenemedi: ' + err.message });
  }
});

// Mesajı geri al (soft delete kaldır, admin/moderatör)
router.post('/:roomId/:messageId/restore', auth, requireRole('admin', 'moderator'), async (req, res) => {
  const { roomId, messageId } = req.params;
  try {
    await messageService.restoreMessage(roomId, messageId);
    res.json({ message: 'Mesaj başarıyla geri alındı.' });
  } catch (err) {
    res.status(500).json({ error: 'Mesaj geri alınırken bir hata oluştu: ' + err.message });
  }
});

// İki kullanıcı arasındaki mesajları getir
router.get('/:userId', auth, async (req, res) => {
  const userId = req.user.id;
  const otherUserId = req.params.userId;
  try {
    const messages = await messageService.getDirectMessages(userId, otherUserId);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// İki kullanıcı arasında mesaj gönder
router.post('/:userId', auth, async (req, res) => {
  const userId = req.user.id;
  const otherUserId = req.params.userId;
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Mesaj metni gerekli' });
  try {
    const message = await messageService.sendDirectMessage(userId, otherUserId, text);
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router; 