import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextField, Button, Typography, Box, CircularProgress } from '@mui/material';
import axios from 'axios';

const AdminLogin = ({ onLogin, onError }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (onError) onError('');
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/login', { email, password });
      const { accessToken, user } = res.data;
      if (user.role === 'admin' || user.role === 'moderator') {
        onLogin(user, accessToken);
        navigate('/admin');
        return; // navigate sonrası başka setState olmasın
      } else {
        if (onError) onError('Yalnızca admin veya moderatörler bu panelden giriş yapabilir.');
      }
    } catch (err) {
      if (onError) onError(err.response?.data?.error || 'Giriş başarısız');
    }
    setLoading(false);
  };

  return (
    <Box maxWidth={400} mx="auto" mt={6}>
      <Typography variant="h5" fontWeight={700} mb={3} align="center">Admin / Moderatör Girişi</Typography>
      <form onSubmit={handleSubmit}>
        <TextField
          label="E-posta"
          value={email}
          onChange={e => setEmail(e.target.value)}
          fullWidth
          required
          sx={{ mb: 2 }}
        />
        <TextField
          label="Şifre"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          fullWidth
          required
          sx={{ mb: 2 }}
        />
        <Button type="submit" variant="contained" color="primary" fullWidth disabled={loading}>
          {loading ? <CircularProgress size={24} /> : 'Giriş Yap'}
        </Button>
      </form>
    </Box>
  );
};

export default AdminLogin; 