import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Box, Paper, Typography, TextField, Button, Stack, Card, CardContent, MenuItem, Select, InputLabel, FormControl, Alert } from '@mui/material';

const MeetingScheduler = ({ token, communities, role }) => {
  const [meetings, setMeetings] = useState([]);
  const [communityId, setCommunityId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState('');
  const [availableCommunities, setAvailableCommunities] = useState([]);

  const navigate = useNavigate();

  // Kullanıcı rolünü çek
  useEffect(() => {
    if (!token) return;
    axios.get('/api/auth/profile', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setUserRole(res.data.role))
      .catch(() => setUserRole(''));
  }, [token]);

  // Kullanıcının topluluklarını çek
  useEffect(() => {
    if (!token) return;
    axios.get('/api/community', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setAvailableCommunities(res.data))
      .catch(() => setAvailableCommunities([]));
  }, [token]);

  const fetchMeetings = async () => {
    try {
      const res = await axios.get('/api/meetings', { headers: { Authorization: `Bearer ${token}` } });
      setMeetings(res.data);
    } catch (err) {
      setError('Toplantılar yüklenemedi');
    }
  };

  useEffect(() => { fetchMeetings(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    try {
      await axios.post('/api/meetings', { community_id: communityId, title, description, date }, { headers: { Authorization: `Bearer ${token}` } });
      setSuccess('Toplantı oluşturuldu!');
      setCommunityId(''); setTitle(''); setDescription(''); setDate('');
      fetchMeetings();
    } catch (err) {
      setError('Toplantı oluşturulamadı: ' + (err.response?.data?.error || err.message));
    }
    setLoading(false);
  };

  return (
    <Box>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={4} alignItems="flex-start" justifyContent="space-between" mb={4}>
        {/* Toplantı oluşturma formu */}
        {(userRole === 'admin' || userRole === 'owner' || userRole === 'moderator') && (
          <Paper elevation={2} sx={{ p: 3, borderRadius: 3, minWidth: 320, bgcolor: '#232526' }}>
            <Typography
              variant="h6"
              fontWeight={900}
              mb={2}
              sx={{
                color: '#FFD600',
                fontFamily: 'Montserrat, sans-serif',
                letterSpacing: 1.5,
                textShadow: '0 2px 8px rgba(0,0,0,0.12)',
              }}
            >
              Yeni Toplantı Oluştur
            </Typography>
            <form onSubmit={handleCreate}>
              <FormControl fullWidth required sx={{ mb: 2 }}>
                <InputLabel id="community-select-label">Topluluk Seç</InputLabel>
                <Select
                  labelId="community-select-label"
                  value={communityId}
                  label="Topluluk Seç"
                  onChange={e => setCommunityId(e.target.value)}
                >
                  <MenuItem value=""><em>Topluluk Seç</em></MenuItem>
                  {availableCommunities.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                </Select>
              </FormControl>
              <TextField
                label="Başlık"
                value={title}
                onChange={e => setTitle(e.target.value)}
                fullWidth
                required
                sx={{ mb: 2 }}
              />
              <TextField
                label="Açıklama"
                value={description}
                onChange={e => setDescription(e.target.value)}
                fullWidth
                multiline
                minRows={2}
                sx={{ mb: 2 }}
              />
              <TextField
                label="Tarih ve Saat"
                type="datetime-local"
                value={date}
                onChange={e => setDate(e.target.value)}
                fullWidth
                required
                InputLabelProps={{ shrink: true }}
                sx={{ mb: 2 }}
              />
              <Button type="submit" variant="contained" color="primary" fullWidth disabled={loading}>
                {loading ? 'Oluşturuluyor...' : 'Oluştur'}
              </Button>
              {success && <Alert severity="success" sx={{ mt: 2 }}>{success}</Alert>}
              {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
            </form>
          </Paper>
        )}
        {/* Toplantı listesi */}
        <Paper elevation={2} sx={{ p: 3, borderRadius: 3, flex: 1, bgcolor: '#fff' }}>
          <Typography variant="h6" fontWeight={700} mb={2}>Toplantılarım</Typography>
          {meetings.length === 0 ? (
            <Typography color="text.secondary">Henüz toplantı yok.</Typography>
          ) : (
            <Stack spacing={2}>
              {meetings.map(m => (
                <Card key={m.id} variant="outlined" sx={{ borderRadius: 2, boxShadow: 0, bgcolor: '#f4f6fa', cursor: 'pointer' }} onClick={() => navigate(`/meetings/${m.id}`)}>
                  <CardContent>
                    <Typography fontWeight={600} color="primary.main">{m.title}</Typography>
                    <Typography variant="body2" color="text.secondary" mb={1}>{m.description}</Typography>
                    <Typography variant="body2" color="secondary.main">{new Date(m.date).toLocaleString()}</Typography>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}
        </Paper>
      </Stack>
    </Box>
  );
};

export default MeetingScheduler; 