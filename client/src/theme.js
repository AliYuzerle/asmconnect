import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  typography: {
    // Tüm uygulamanın ana font ailesi
    fontFamily: '"Poppins", "Roboto", "Arial", sans-serif',
    // Varsayılan yazı boyutu (body1 ve çoğu metin için)
    fontSize: 11, // px cinsinden (ör: 16px)

    // Başlıklar (h1-h6) için özel boyut ve kalınlıklar
    h1: { fontSize: '2.5rem', fontWeight: 500 }, // En büyük başlık (örn: sayfa başlığı)
    h2: { fontSize: '2rem', fontWeight: 500 },   // Büyük başlık
    h3: { fontSize: '1.75rem', fontWeight: 500 },// Orta başlık
    h4: { fontSize: '1.5rem', fontWeight: 500 }, // Küçük başlık
    h5: { fontSize: '1.25rem', fontWeight: 500 },// Daha küçük başlık
    h6: { fontSize: '1rem', fontWeight: 500 },   // En küçük başlık

    // Gövde metinleri
    body1: { fontSize: '1rem', fontWeight: 500 },      // Ana metin (varsayılan)
    body2: { fontSize: '0.875rem', fontWeight: 500 },  // İkincil metin (ör: açıklama, küçük yazı)
  },
});

export default theme; 