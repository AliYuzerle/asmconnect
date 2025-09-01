import React, { useState } from 'react';
import axios from '../../axiosInstance';
import { Box, Paper, Typography, TextField, Button, Snackbar, Alert, CircularProgress } from '@mui/material';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';

const Register = ({ onRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarType, setSnackbarType] = useState('success');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/register', { name, email, password });
      setSuccess(res.data.message + ' Lütfen e-posta adresinizi doğrulayın.');
      setSnackbarType('success');
      setSnackbarOpen(true);
      setTimeout(() => {
        if (onRegister) onRegister();
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Kayıt başarısız');
      setSnackbarType('error');
      setSnackbarOpen(true);
    }
    setLoading(false);
  };

  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh" bgcolor="#f5f6fa">
      <Paper elevation={4} sx={{ p: 4, maxWidth: 400, width: '100%' }}>
        <Box display="flex" flexDirection="column" alignItems="center" mb={2}>
          <PersonAddAlt1Icon color="primary" sx={{ fontSize: 40, mb: 1 }} />
          <Typography variant="h5" fontWeight={700} gutterBottom>Kayıt Ol</Typography>
          <Typography variant="body2" color="text.secondary">Hemen yeni bir hesap oluştur.</Typography>
        </Box>
        <form onSubmit={handleSubmit}>
          {loading && (
            <Box display="flex" justifyContent="center" mb={2}>
              <CircularProgress size={32} color="primary" />
            </Box>
          )}
          <TextField
            label="Ad Soyad"
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            fullWidth
            margin="normal"
            required
            autoFocus
          />
          <TextField
            label="E-posta"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            fullWidth
            margin="normal"
            required
          />
          <TextField
            label="Şifre"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            fullWidth
            margin="normal"
            required
          />
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            sx={{ mt: 2, mb: 1 }}
            disabled={loading}
          >
            {loading ? 'Kayıt...' : 'Kayıt Ol'}
          </Button>
        </form>
        <Snackbar open={snackbarOpen} autoHideDuration={4000} onClose={() => setSnackbarOpen(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
          <Alert severity={snackbarType} onClose={() => setSnackbarOpen(false)} sx={{ width: '100%' }}>
            {snackbarType === 'error' ? error : success}
          </Alert>
        </Snackbar>
      </Paper>
    </Box>
  );
};

export default Register; 