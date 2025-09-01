import React, { useState } from 'react';
import { Box, Paper, Typography, TextField, Button, Tabs, Tab, Snackbar, Alert } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Link as RouterLink } from 'react-router-dom';
import Link from '@mui/material/Link';

const Login = ({ onLogin }) => {
  const [tab, setTab] = useState(0);
  const navigate = useNavigate();

  function UserLoginForm() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [snackbarOpen, setSnackbarOpen] = useState(false);
    const handleSubmit = async (e) => {
      e.preventDefault();
      setError('');
      try {
        const res = await axios.post('/api/auth/login', { email, password });
        const { user, accessToken } = res.data;
        if (onLogin) onLogin(user, accessToken);
        if (user.role === 'admin') navigate('/admin');
        else navigate('/profile');
      } catch (err) {
        setError(err.response?.data?.error || 'Giriş başarısız');
        setSnackbarOpen(true);
      }
    };
    return (
      <form onSubmit={handleSubmit}>
        <Box display="flex" flexDirection="column" alignItems="center" mb={2}>
          <LockOutlinedIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
          <Typography variant="h5" fontWeight={700} mb={2}>Kullanıcı Girişi</Typography>
        </Box>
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
        <Button type="submit" variant="contained" color="primary" fullWidth>
          Giriş Yap
        </Button>
        <Box display="flex" justifyContent="space-between" mt={2}>
          <Link component={RouterLink} to="/register" underline="hover">Kayıt Ol</Link>
          <Link component={RouterLink} to="/verify-email" underline="hover">Şifremi Unuttum</Link>
        </Box>
        <Snackbar open={snackbarOpen} autoHideDuration={4000} onClose={() => setSnackbarOpen(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
          <Alert severity="error" onClose={() => setSnackbarOpen(false)} sx={{ width: '100%' }}>{error}</Alert>
        </Snackbar>
      </form>
    );
  }

  function AdminLoginForm() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [snackbarOpen, setSnackbarOpen] = useState(false);
    const handleSubmit = async (e) => {
      e.preventDefault();
      setError('');
      try {
        const res = await axios.post('/api/auth/login', { email, password });
        const { user, accessToken } = res.data;
        if (user.role === 'admin' || user.role === 'moderator') {
          if (onLogin) onLogin(user, accessToken);
          navigate('/admin');
        } else {
          throw new Error('Yalnızca admin veya moderatörler bu panelden giriş yapabilir.');
        }
      } catch (err) {
        setError(err.response?.data?.error || err.message || 'Giriş başarısız');
        setSnackbarOpen(true);
      }
    };
    return (
      <form onSubmit={handleSubmit}>
        <Box display="flex" flexDirection="column" alignItems="center" mb={2}>
          <LockOutlinedIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
          <Typography variant="h5" fontWeight={700} mb={2}>Admin / Moderatör Girişi</Typography>
        </Box>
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
        <Button type="submit" variant="contained" color="primary" fullWidth>
          Giriş Yap
        </Button>
        <Box display="flex" justifyContent="flex-end" mt={2}>
          <Link component={RouterLink} to="/verify-email" underline="hover">Şifremi Unuttum</Link>
        </Box>
        <Snackbar open={snackbarOpen} autoHideDuration={4000} onClose={() => setSnackbarOpen(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
          <Alert severity="error" onClose={() => setSnackbarOpen(false)} sx={{ width: '100%' }}>{error}</Alert>
        </Snackbar>
      </form>
    );
  }

  return (
    <Box maxWidth={420} mx="auto" mt={6}>
      <Paper elevation={3} sx={{ p: 3, borderRadius: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} centered sx={{ mb: 3 }}>
          <Tab label="Kullanıcı Girişi" />
          <Tab label="Admin / Moderatör Girişi" />
        </Tabs>
        {tab === 0 && <UserLoginForm />}
        {tab === 1 && <AdminLoginForm />}
      </Paper>
    </Box>
  );
};

export default Login; 