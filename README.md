# ASMConnect

Kurumsal İletişim ve Toplantı Platformu (Zoom'un basit versiyonu)

## Özellikler
- Kullanıcı kayıt/giriş/profil yönetimi (JWT, Firebase Auth)
- Gerçek zamanlı birebir ve grup mesajlaşma (Socket.IO, Firebase Realtime DB)
- Topluluk ve toplantı yönetimi (rol tabanlı)
- Dosya paylaşımı (Firebase Storage, güvenli URL)
- Modüler, ölçeklenebilir, WebRTC entegrasyonuna uygun yapı
- Responsive ve tarayıcı uyumlu arayüz

## Proje Yapısı

```
asmconnect/
├── client/                  # React.js frontend
│   ├── public/
│   └── src/
│       ├── components/
│       │   ├── Auth/
│       │   │   ├── Login.js
│       │   │   ├── Register.js
│       │   │   └── Profile.js
│       │   ├── Messaging/
│       │   │   └── Chat.js
│       │   ├── Community/
│       │   │   ├── CommunityList.js
│       │   │   └── MeetingScheduler.js
│       │   ├── FileSharing/
│       │   │   └── FileUpload.js
│       │   └── ...
│       ├── firebase/
│       │   └── firebaseConfig.js
│       ├── App.js
│       └── index.js
├── server/                  # Node.js + Express backend
│   ├── routes/
│   │   ├── auth.js
│   │   ├── community.js
│   │   └── meetings.js
│   ├── socket/
│   │   └── messaging.js
│   ├── models/
│   │   ├── user.sql
│   │   ├── message.sql
│   │   ├── community.sql
│   │   └── meeting.sql
│   ├── middleware/
│   │   └── auth.js
│   ├── utils/
│   │   └── jwt.js
│   ├── app.js
│   └── server.js
├── .env.example             # Ortam değişkenleri örneği
├── package.json
└── README.md
```

## Kurulum

### 1. Depoyu Klonlayın
```bash
git clone https://github.com/YOUR_USERNAME/asmconnect.git
cd asmconnect
```

### 2. Ortam Değişkenlerini Ayarlayın
```bash
# Client için
cp client/env.example client/.env

# Server için  
cp server/env.example server/.env
```

Her iki `.env` dosyasını kendi Firebase proje bilgilerinizle doldurun.

### 3. Bağımlılıkları Yükleyin
```bash
cd client && npm install
cd ../server && npm install
```

### 4. Firebase Yapılandırması
- [Firebase Console](https://console.firebase.google.com/)'da yeni proje oluşturun
- Authentication, Realtime Database ve Storage'ı etkinleştirin
- Proje ayarlarından Firebase config bilgilerini alın
- `client/.env` ve `server/.env` dosyalarını bu bilgilerle doldurun
- Firebase Service Account Key'i indirip `server/firebaseServiceAccountKey.json` olarak kaydedin

### 5. Veritabanı Kurulumu (İsteğe Bağlı)
- Gelecekte PostgreSQL'e geçiş için `server/models/` klasöründeki SQL şemalarını kullanabilirsiniz
- Şu anda Firebase Realtime Database kullanılmaktadır

### 6. Sunucuyu Başlatın
```bash
cd server && npm start
```

### 7. Frontend'i Başlatın
```bash
cd client && npm start
```

## Ortam Değişkenleri

### Client (.env)
```env
REACT_APP_FIREBASE_API_KEY=your_firebase_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_DATABASE_URL=https://your_project-default-rtdb.region.firebasedatabase.app
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
REACT_APP_API_URL=http://localhost:5000
```

### Server (.env)
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your_super_secret_jwt_key
FIREBASE_DATABASE_URL=https://your_project-default-rtdb.region.firebasedatabase.app
DATABASE_URL=postgres://username:password@localhost:5432/asmconnect
CORS_ORIGIN=http://localhost:3000
```

## Test
- React: `npm test` (Jest)
- Backend: `npm test` (Mocha)
- API: Postman ile test edilebilir.

## Tarayıcı Uyumluluğu
- Chrome, Firefox, Safari, Edge üzerinde test edilmiştir.
- BrowserStack ile çapraz tarayıcı testleri önerilir.

## Sanal Sunucu ve HTTPS
- DigitalOcean gibi bir sunucuya kurulum için Nginx reverse proxy ve Let's Encrypt SSL önerilir.
- Sunucuya HTTPS desteği eklemek için örnek Nginx config ve SSL talimatları aşağıda verilmiştir:

```
server {
    listen 443 ssl;
    server_name yourdomain.com;
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    location /api/ {
        proxy_pass http://localhost:5000/;
    }
    location / {
        proxy_pass http://localhost:3000/;
    }
}
```

## Modüller ve Açıklamalar
- **Auth:** Kullanıcı kayıt/giriş, JWT, Firebase Auth
- **Messaging:** Gerçek zamanlı chat, Socket.IO, Firebase Realtime DB
- **Community/Meetings:** Topluluk ve toplantı yönetimi
- **FileSharing:** Dosya yükleme/indirme, Firebase Storage
- **Security:** JWT, HTTPS, erişim kontrolü

## Performans, Güvenlik ve Modülerlik Önerileri

### Performans
- **Veritabanı:** Sık sorgulanan alanlarda (ör. email, user_id, community_id) indeks kullanın.
- **Firebase Realtime Database:** Veri yapısını düz ve erişimi hızlı tutun. Büyük veri setlerinde sayfalama/limit kullanın.
- **Frontend:** React bileşenlerinde gereksiz render'ı önlemek için memoization (React.memo, useMemo) kullanın.
- **Backend:** API yanıtlarını cache'lemek için Redis gibi çözümler eklenebilir.

### Güvenlik
- **JWT:** Token süresini kısa tutun, refresh token mekanizması ekleyin.
- **Firebase Storage:** Dosya erişim kurallarını Firebase Console'dan kısıtlayın (sadece oturum açmış kullanıcılar erişebilsin).
- **HTTPS:** Tüm ortamda HTTPS zorunlu olsun. Sunucuya Let's Encrypt ile ücretsiz SSL kurulumu önerilir.
- **Çevre Değişkenleri:** Tüm hassas bilgiler `.env` dosyasında tutulmalı, kodda hardcoded olmamalı.
- **Rate Limiting:** API endpoint'lerine rate limit ekleyin (ör. express-rate-limit).
- **Input Validation:** Hem frontend hem backend'de kullanıcıdan gelen verileri doğrulayın.

### Modülerlik ve Genişletilebilirlik
- **Modül Yapısı:** Her ana özellik (auth, messaging, community, meetings, file-sharing) ayrı modül ve klasörlerde tutulmalı.
- **WebRTC:** Video/sesli görüşme ve ekran paylaşımı için ileride `src/components/WebRTC/` ve `server/webrtc/` gibi modüller eklenebilir.
- **Test:** Her yeni özellik için birim testleri ve mock API yanıtları eklenmeli.

### Tarayıcı Uyumluluğu ve Test
- **Manuel Test:** Chrome, Firefox, Safari, Edge gibi ana tarayıcılarda test edin.
- **BrowserStack:** Farklı cihaz ve tarayıcı kombinasyonlarında otomatik test için kullanabilirsiniz.
- **Mobil Uyumluluk:** Tüm bileşenler responsive ve dokunmatik uyumlu olmalı.

---

## Son Gözden Geçirme
- Kodlarınızda açıklayıcı yorumlar ve fonksiyon/endpoint başlıkları kullanın.
- Her modülün kendi README veya açıklama dosyası olması faydalı olur.
- Projeyi canlıya almadan önce güvenlik ve yük testleri yapın.
- Katkı ve hata bildirimleri için GitHub Issues ve Pull Request süreçlerini kullanın.

---

Proje ile ilgili ek sorularınız veya yeni özellik talepleriniz için tekrar iletişime geçebilirsiniz!

## Güvenlik Notları
- Bu proje hassas bilgileri environment variables ile yönetir
- Firebase Service Account Key dosyası `.gitignore` ile korunur
- Production ortamında güçlü JWT secret kullanın
- HTTPS kullanımı zorunludur

## Katkı ve Lisans
- Katkıda bulunmak için PR gönderebilirsiniz
- MIT Lisansı

## Sorun Giderme
- Firebase bağlantı sorunları için console loglarını kontrol edin
- Environment variables'ların doğru yüklendiğinden emin olun
- CORS hataları için server/.env'deki CORS_ORIGIN'i kontrol edin 