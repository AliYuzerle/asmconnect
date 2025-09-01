import React, { useState, useEffect } from 'react';
import axios from '../../axiosInstance';
import { Box, Paper, Typography, TextField, Button, Alert, CircularProgress, Divider, Stack, Avatar } from '@mui/material';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import LockResetIcon from '@mui/icons-material/LockReset';

const Profile = ({ onLogout }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get('/api/auth/profile', {
          headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
        });
        setName(res.data.name);
        setEmail(res.data.email);
      } catch (err) {
        if (err.response && (err.response.status === 401 || err.response.status === 403)) {
          if (onLogout) onLogout();
        } else {
          setError('Profil alınamadı: ' + (err.response?.data?.error || err.message));
        }
      }
      setLoading(false);
    };
    fetchProfile();
    // eslint-disable-next-line
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await axios.patch('/api/auth/profile', { name, email }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
      });
      setMessage('Profil güncellendi!');
      setName(res.data.user.name);
      setEmail(res.data.user.email);
    } catch (err) {
      if (err.response && (err.response.status === 401 || err.response.status === 403)) {
        if (onLogout) onLogout();
      } else {
        setError('Güncelleme başarısız: ' + (err.response?.data?.error || err.message));
      }
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwMessage('');
    setPwLoading(true);
    try {
      await axios.post('/api/auth/change-password', {
        currentPassword,
        newPassword
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
      });
      setPwMessage('Şifre başarıyla değiştirildi!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      if (err.response && (err.response.status === 401 || err.response.status === 403)) {
        if (onLogout) onLogout();
      } else {
        setPwError('Şifre değiştirilemedi: ' + (err.response?.data?.error || err.message));
      }
    }
    setPwLoading(false);
  };

  if (loading) return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh" bgcolor="#f5f6fa">
      <CircularProgress />
    </Box>
  );

  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh" bgcolor="#f5f6fa">
      <Paper elevation={4} sx={{ p: 4, maxWidth: 420, width: '100%', borderRadius: 3, bgcolor: '#fff' }}>
        <Stack spacing={3} alignItems="center">
          <Avatar sx={{ width: 72, height: 72, bgcolor: 'primary.main', mb: 1 }}>
            <AccountCircleIcon sx={{ fontSize: 56 }} />
          </Avatar>
          <Box textAlign="center">
            <Typography variant="h5" fontWeight={700} gutterBottom>Profilim</Typography>
            <Typography variant="body2" color="text.secondary">Kişisel bilgilerini güncelle.</Typography>
          </Box>
          <form onSubmit={handleUpdate} style={{ width: '100%' }}>
            <Stack spacing={2}>
              <TextField
                label="Ad Soyad"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                fullWidth
                required
                autoFocus
              />
              <TextField
                label="E-posta"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                fullWidth
                required
              />
              <Button type="submit" variant="contained" color="primary" fullWidth>
                Güncelle
              </Button>
              {message && <Alert severity="success">{message}</Alert>}
              {error && <Alert severity="error">{error}</Alert>}
            </Stack>
          </form>
          <Divider sx={{ width: '100%' }}>
            <LockResetIcon color="primary" />
          </Divider>
          <Box textAlign="center">
            <Typography variant="h6" fontWeight={700} gutterBottom>Şifre Değiştir</Typography>
            <Typography variant="body2" color="text.secondary">Mevcut şifreni ve yeni şifreni gir.</Typography>
          </Box>
          <form onSubmit={handlePasswordChange} style={{ width: '100%' }}>
            <Stack spacing={2}>
              <TextField
                label="Mevcut Şifre"
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                fullWidth
                required
              />
              <TextField
                label="Yeni Şifre"
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                fullWidth
                required
              />
              <Button type="submit" variant="contained" color="primary" fullWidth disabled={pwLoading} startIcon={pwLoading ? <CircularProgress size={20} color="inherit" /> : undefined}>
                {pwLoading ? 'Değiştiriliyor...' : 'Şifreyi Değiştir'}
              </Button>
              {pwMessage && <Alert severity="success">{pwMessage}</Alert>}
              {pwError && <Alert severity="error">{pwError}</Alert>}
            </Stack>
          </form>
        </Stack>
      </Paper>
    </Box>
  );
};

export default Profile; 