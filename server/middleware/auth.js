const jwt = require('jsonwebtoken');
const userService = require('../services/userService');

module.exports = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token gerekli' });
  
  jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Geçersiz token' });
    
    try {
      // Kullanıcıyı DB'den al ve güncel rol bilgisini kontrol et
      const user = await userService.getUserById(decoded.id);
      if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
      if (user.banned) return res.status(403).json({ error: 'Hesabınız banlanmıştır. Lütfen yöneticiyle iletişime geçin.' });
      // Token'daki rol yerine DB'deki güncel rolü kullan
      req.user = {
        id: user.id,
        email: user.email,
        role: user.role // DB'den güncel rol
      };
      next();
    } catch (error) {
      return res.status(500).json({ error: 'Kullanıcı bilgileri alınamadı' });
    }
  });
}; 