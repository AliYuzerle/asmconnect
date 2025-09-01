import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from '../../axiosInstance';
import { getAuth, applyActionCode } from 'firebase/auth';
import { Box, Paper, Typography, Alert, CircularProgress } from '@mui/material';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const oobCode = searchParams.get('oobCode');
    if (!oobCode) {
      setError('Doğrulama kodu eksik veya hatalı. Lütfen e-posta adresinize gelen doğrulama linkini tekrar kontrol edin.');
      setLoading(false);
      return;
    }
    const verify = async () => {
      try {
        const auth = getAuth();
        await applyActionCode(auth, oobCode); // Client SDK ile doğrula
        // Şimdi backend'e email ile doğrulama güncellemesi için istek at
        const email = auth.currentUser?.email || auth.currentUser?.providerData?.[0]?.email;
        if (!email) throw new Error('Kullanıcı e-posta adresi bulunamadı. Lütfen tekrar giriş yapmayı deneyin.');
        await axios.post('/api/auth/verify-email', { email });
        setMessage('E-posta adresiniz başarıyla doğrulandı! Artık giriş yapabilirsiniz.');
      } catch (err) {
        let msg = err.message || 'Bilinmeyen hata';
        if (msg.includes('auth/invalid-action-code')) {
          msg = 'Doğrulama kodu geçersiz veya süresi dolmuş. Lütfen e-posta adresinize gelen en güncel doğrulama linkini kullanın veya yeni bir doğrulama e-postası isteyin.';
        }
        setError('Doğrulama başarısız: ' + msg);
      }
      setLoading(false);
    };
    verify();
  }, [searchParams]);

  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh" bgcolor="#f5f6fa">
      <Paper elevation={4} sx={{ p: 4, maxWidth: 400, width: '100%' }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>E-posta Doğrulama</Typography>
        {loading && <Box display="flex" justifyContent="center" alignItems="center" minHeight="120px"><CircularProgress /></Box>}
        {message && <Alert severity="success" sx={{ mt: 2 }}>{message}</Alert>}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </Paper>
    </Box>
  );
};

export default VerifyEmail; 