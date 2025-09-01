const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const admin = require('firebase-admin');
const userService = require('../services/userService');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { addUserLog, getUserLogs, getSettings, setMaintenanceMode, isMaintenanceMode, addSystemAnnouncement, getSystemAnnouncements, softDeleteSystemAnnouncement, updateSystemAnnouncement } = require('../services/userService');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

async function sendVerificationEmail(to, link) {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to,
    subject: 'E-posta Doğrulama',
    html: `<p>Hesabınızı doğrulamak için <a href="${link}">buraya tıklayın</a>.</p>`
  });
}

function generateAccessToken(user) {
  // Sadece temel bilgileri token'a ekle, rol DB'den kontrol edilecek
  return jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '15m' });
}
function generateRefreshToken() {
  return crypto.randomBytes(64).toString('hex');
}

function isStrongPassword(password) {
  return typeof password === 'string' && password.length >= 8 && /[a-zA-Z]/.test(password);
}

// Bakım modu kontrol middleware'i
async function maintenanceGuard(req, res, next) {
  const maintenance = await isMaintenanceMode();
  if (maintenance && (!req.user || req.user.role !== 'admin')) {
    return res.status(503).json({ error: 'Sistem bakım modunda. Lütfen daha sonra tekrar deneyin.' });
  }
  next();
}

// Kullanıcı Kaydı
router.post('/register', maintenanceGuard, async (req, res) => {
  console.log('Kayıt endpointi çağrıldı:', req.body);
  const { email, password, name } = req.body;
  if (!email || !password || !name) return res.status(400).json({ error: 'Eksik alanlar' });
  if (!isStrongPassword(password)) return res.status(400).json({ error: 'Şifre en az 8 karakter ve en az 1 harf içermelidir.' });
  try {
    // Firebase Auth ile kullanıcı oluştur
    const userRecord = await admin.auth().createUser({ email, password, displayName: name });
    // E-posta doğrulama linki oluştur
    const actionCodeSettings = {
      url: process.env.EMAIL_VERIFY_REDIRECT_URL || 'http://localhost:3000/verify-email',
      handleCodeInApp: true
    };
    const verifyLink = await admin.auth().generateEmailVerificationLink(email, actionCodeSettings);
    // E-posta gönder
    await sendVerificationEmail(email, verifyLink);
    // Realtime DB'ye kaydet
    const hash = await bcrypt.hash(password, 10);
    const refreshToken = generateRefreshToken();
    await userService.createUser({ id: userRecord.uid, email, password: hash, name, role: 'user', refreshToken, emailVerified: false });
    res.status(201).json({ message: 'Kayıt başarılı, e-posta doğrulama linki gönderildi', uid: userRecord.uid, verifyLink });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// E-posta doğrulama endpoint'i
router.post('/verify-email', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'E-posta eksik' });
    // Firebase Auth'ta emailVerified alanını true yap
    const userRecord = await admin.auth().getUserByEmail(email);
    if (!userRecord.emailVerified) {
      await admin.auth().updateUser(userRecord.uid, { emailVerified: true });
    }
    // Realtime DB'de de güncelle
    await userService.updateUser(userRecord.uid, { emailVerified: true });
    res.json({ message: 'E-posta doğrulandı' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Kullanıcı Girişi
router.post('/login', maintenanceGuard, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Eksik alanlar' });
  try {
    // Realtime DB'den kullanıcıyı bul
    const user = await userService.getUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'Kullanıcı bulunamadı' });
    if (user.banned) return res.status(403).json({ error: 'Hesabınız banlanmıştır. Lütfen yöneticiyle iletişime geçin.' });
    // Firebase Auth'tan kullanıcıyı bul ve emailVerified kontrolü yap
    const userRecord = await admin.auth().getUserByEmail(email);
    if (!userRecord.emailVerified) return res.status(401).json({ error: 'E-posta doğrulanmadı. Lütfen e-posta adresinizi doğrulayın.' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Şifre hatalı' });
    // Refresh token üret/güncelle
    const refreshToken = generateRefreshToken();
    await userService.updateUser(user.id, { refreshToken });
    // JWT oluştur
    const accessToken = generateAccessToken(user);
    await addUserLog(user.id, 'login', { email: user.email });
    res.json({ accessToken, refreshToken, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Refresh Token endpoint
router.post('/refresh-token', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: 'Refresh token gerekli' });
  try {
    // Refresh token ile kullanıcıyı bul
    const user = await userService.getUserByRefreshToken(refreshToken);
    if (!user) return res.status(401).json({ error: 'Geçersiz refresh token' });
    // Yeni access token üret
    const accessToken = generateAccessToken(user);
    res.json({ accessToken });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Profil Bilgisi (korumalı)
const authMiddleware = require('../middleware/auth');
const requireRole = require('../middleware/role');
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await userService.getUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Profil Güncelleme (korumalı)
router.patch('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, email } = req.body;
    const userId = req.user.id;
    // Kullanıcıyı bul
    const user = await userService.getUserById(userId);
    if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    // Firebase Auth'ta güncelle
    const updateObj = {};
    if (name) updateObj.displayName = name;
    if (email && email !== user.email) updateObj.email = email;
    if (Object.keys(updateObj).length > 0) {
      await admin.auth().updateUser(userId, updateObj);
    }
    // Realtime DB'de güncelle
    const updatedUser = {
      ...user,
      name: name || user.name,
      email: email || user.email
    };
    await userService.updateUser(userId, updatedUser);
    res.json({ message: 'Profil güncellendi', user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Şifre Değiştirme (korumalı)
router.post('/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Eksik alanlar' });
    if (!isStrongPassword(newPassword)) return res.status(400).json({ error: 'Yeni şifre en az 8 karakter ve en az 1 harf içermelidir.' });
    const userId = req.user.id;
    // Kullanıcıyı bul
    const user = await userService.getUserById(userId);
    if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    // Mevcut şifreyi kontrol et
    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(401).json({ error: 'Mevcut şifre yanlış' });
    // Firebase Auth'ta güncelle
    await admin.auth().updateUser(userId, { password: newPassword });
    // Realtime DB'de hashlenmiş şifreyi güncelle
    const hash = await bcrypt.hash(newPassword, 10);
    await userService.updateUser(userId, { password: hash });
    res.json({ message: 'Şifre başarıyla değiştirildi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Şifre Sıfırlama (forgot password)
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'E-posta gerekli' });
    // Firebase Auth ile şifre sıfırlama e-postası gönder
    const actionCodeSettings = {
      url: process.env.PASSWORD_RESET_REDIRECT_URL || 'http://localhost:3000/reset-password',
      handleCodeInApp: true
    };
    const link = await admin.auth().generatePasswordResetLink(email, actionCodeSettings);
    // Burada e-posta göndermek için bir e-posta servisi entegre edebilirsin.
    // Şimdilik sadece linki dönüyoruz.
    res.json({ message: 'Şifre sıfırlama bağlantısı oluşturuldu', link });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Doğrulama e-postasını tekrar gönderme
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'E-posta gerekli' });
    // Firebase Auth'ta kullanıcıyı bul
    const userRecord = await admin.auth().getUserByEmail(email);
    if (userRecord.emailVerified) return res.status(400).json({ error: 'E-posta zaten doğrulanmış.' });
    // Yeni doğrulama linki oluştur
    const actionCodeSettings = {
      url: process.env.EMAIL_VERIFY_REDIRECT_URL || 'http://localhost:3000/verify-email',
      handleCodeInApp: true
    };
    const verifyLink = await admin.auth().generateEmailVerificationLink(email, actionCodeSettings);
    await sendVerificationEmail(email, verifyLink);
    res.json({ message: 'Doğrulama e-postası tekrar gönderildi.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin atama endpoint'i (sadece admin/owner'lar kullanabilir)
router.post('/assign-admin', authMiddleware, requireRole('admin', 'owner'), async (req, res) => {
  try {
    const { targetUserId } = req.body;
    if (!targetUserId) return res.status(400).json({ error: 'Hedef kullanıcı ID gerekli' });
    // Hedef kullanıcıyı bul
    const targetUser = await userService.getUserById(targetUserId);
    if (!targetUser) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    // Admin rolünü ata
    await userService.updateUser(targetUserId, { role: 'admin' });
    await addUserLog(targetUserId, 'assign-admin', { by: req.user.id });
    res.json({ message: `${targetUser.email} kullanıcısı admin yapıldı` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Kullanıcıyı devre dışı bırak (admin/owner)
router.post('/deactivate', authMiddleware, requireRole('admin', 'owner'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'Kullanıcı ID gerekli' });
    await userService.updateUser(userId, { status: 'inactive' });
    await addUserLog(userId, 'deactivate', { by: req.user.id });
    res.json({ message: 'Kullanıcı devre dışı bırakıldı' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Kullanıcıyı tekrar aktif et (admin/owner)
router.post('/activate', authMiddleware, requireRole('admin', 'owner'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'Kullanıcı ID gerekli' });
    await userService.updateUser(userId, { status: 'active' });
    await addUserLog(userId, 'activate', { by: req.user.id });
    res.json({ message: 'Kullanıcı tekrar aktif edildi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Kullanıcıyı tamamen sil (admin/owner)
router.post('/delete', authMiddleware, requireRole('admin', 'owner'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'Kullanıcı ID gerekli' });
    await require('../services/userService').deleteUser(userId);
    await addUserLog(userId, 'delete', { by: req.user.id });
    res.json({ message: 'Kullanıcı silindi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Tüm kullanıcıları listele (opsiyonel: tümünü veya sadece aktifleri göster)
router.get('/users', authMiddleware, async (req, res) => {
  try {
    const all = req.query.all === 'true';
    const users = await userService.getAllUsers(!all ? true : false);
    const safeUsers = users.map(user => ({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      emailVerified: user.emailVerified,
      status: user.status
    }));
    res.json(safeUsers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Kullanıcıyı banla (admin/owner)
router.post('/ban', authMiddleware, requireRole('admin', 'owner'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'Kullanıcı ID gerekli' });
    await userService.updateUser(userId, { banned: true });
    await addUserLog(userId, 'ban', { by: req.user.id });
    res.json({ message: 'Kullanıcı banlandı' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Kullanıcı ban kaldır (admin/owner)
router.post('/unban', authMiddleware, requireRole('admin', 'owner'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'Kullanıcı ID gerekli' });
    await userService.updateUser(userId, { banned: false });
    await addUserLog(userId, 'unban', { by: req.user.id });
    res.json({ message: 'Kullanıcının banı kaldırıldı' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Kullanıcıya moderatör atama (admin/owner)
router.post('/assign-moderator', authMiddleware, requireRole('admin', 'owner'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'Kullanıcı ID gerekli' });
    await userService.updateUser(userId, { role: 'moderator' });
    await addUserLog(userId, 'assign-moderator', { by: req.user.id });
    res.json({ message: 'Kullanıcı moderatör yapıldı' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Kullanıcıdan moderatör yetkisini kaldır (admin/owner)
router.post('/remove-moderator', authMiddleware, requireRole('admin', 'owner'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'Kullanıcı ID gerekli' });
    await userService.updateUser(userId, { role: 'user' });
    await addUserLog(userId, 'remove-moderator', { by: req.user.id });
    res.json({ message: 'Kullanıcı moderatörlükten çıkarıldı' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Kullanıcı aktiviteleri/logları (admin/owner)
router.get('/user-logs/:userId', authMiddleware, requireRole('admin', 'owner'), async (req, res) => {
  try {
    const { userId } = req.params;
    const logs = await getUserLogs(userId, 100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sistem ayarlarını getir (herkes)
router.get('/system/settings', async (req, res) => {
  try {
    const settings = await getSettings();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Ayarlar alınamadı: ' + err.message });
  }
});
// Bakım modunu aç/kapat (sadece admin)
router.post('/system/maintenance', authMiddleware, requireRole('admin'), async (req, res) => {
  const { enabled } = req.body;
  try {
    await setMaintenanceMode(enabled);
    res.json({ message: `Bakım modu ${enabled ? 'aktif' : 'devre dışı'} edildi.` });
  } catch (err) {
    res.status(500).json({ error: 'Bakım modu değiştirilemedi: ' + err.message });
  }
});

// Sistem genel duyurusu ekle (admin)
router.post('/system/announcement', authMiddleware, requireRole('admin'), async (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Başlık ve içerik gerekli.' });
  try {
    const announcement = await addSystemAnnouncement({ title, content, createdBy: req.user.id });
    res.status(201).json(announcement);
  } catch (err) {
    res.status(500).json({ error: 'Duyuru eklenemedi: ' + err.message });
  }
});
// Sistem genel duyurularını listele (herkes)
router.get('/system/announcements', async (req, res) => {
  const { includeDeleted } = req.query;
  try {
    const anns = await getSystemAnnouncements(includeDeleted === 'true');
    res.json(anns);
  } catch (err) {
    res.status(500).json({ error: 'Duyurular listelenemedi: ' + err.message });
  }
});
// Sistem genel duyurusunu sil (soft delete, admin)
router.delete('/system/announcement/:announcementId', authMiddleware, requireRole('admin'), async (req, res) => {
  const { announcementId } = req.params;
  try {
    await softDeleteSystemAnnouncement(announcementId);
    res.json({ message: 'Duyuru başarıyla silindi.' });
  } catch (err) {
    res.status(500).json({ error: 'Duyuru silinemedi: ' + err.message });
  }
});
// Sistem genel duyurusunu güncelle (admin)
router.patch('/system/announcement/:announcementId', authMiddleware, requireRole('admin'), async (req, res) => {
  const { announcementId } = req.params;
  const updates = req.body;
  try {
    await updateSystemAnnouncement(announcementId, updates);
    res.json({ message: 'Duyuru başarıyla güncellendi.' });
  } catch (err) {
    res.status(500).json({ error: 'Duyuru güncellenemedi: ' + err.message });
  }
});

module.exports = router; 