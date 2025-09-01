import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Box, Card, CardContent, Typography, Button, TextField, Divider, Avatar, List, ListItem, ListItemAvatar, ListItemText, Stack, CircularProgress, Tabs, Tab, Autocomplete } from '@mui/material';
import GroupsIcon from '@mui/icons-material/Groups';
import AddIcon from '@mui/icons-material/Add';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';

const CommunityList = ({ token }) => {
  const [allCommunities, setAllCommunities] = useState([]);
  const [myCommunities, setMyCommunities] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState('');
  const [user, setUser] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedCommunity, setSelectedCommunity] = useState(null);
  const [tab, setTab] = useState(0);
  const [members, setMembers] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [messageInput, setMessageInput] = useState("");
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementContent, setAnnouncementContent] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUserToAdd, setSelectedUserToAdd] = useState(null);
  const [usersLoading, setUsersLoading] = useState(false);

  useEffect(() => {
    axios.get('/api/auth/profile', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        setRole(res.data.role);
        setUser(res.data);
      })
      .catch(() => setRole(''));
  }, [token]);

  const fetchCommunities = async () => {
    setLoading(true);
    try {
      const [allRes, myRes] = await Promise.all([
        axios.get('/api/community/all', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/community', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setAllCommunities(allRes.data);
      setMyCommunities(myRes.data);
    } catch (err) {}
    setLoading(false);
  };

  useEffect(() => { fetchCommunities(); }, [token]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/api/community', { name, description }, { headers: { Authorization: `Bearer ${token}` } });
      setName('');
      setDescription('');
      fetchCommunities();
    } catch (err) {}
    setLoading(false);
  };

  const handleJoin = async (id) => {
    setLoading(true);
    try {
      await axios.post(`/api/community/join/${id}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchCommunities();
    } catch (err) {}
    setLoading(false);
  };

  const handleLeave = async (id) => {
    setLoading(true);
    try {
      await axios.post(`/api/community/leave/${id}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchCommunities();
      if (selectedCommunity && selectedCommunity.id === id) setSelectedCommunity(null);
    } catch (err) {}
    setLoading(false);
  };

  useEffect(() => {
    if (!selectedCommunity) return;
    setLoadingDetails(true);
    axios.get(`/api/community/${selectedCommunity.id}/members/details`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setMembers(res.data))
      .catch(() => setMembers([]));
    axios.get(`/api/community/${selectedCommunity.id}/announcements`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setAnnouncements(res.data))
      .catch(() => setAnnouncements([]));
    axios.get(`/api/community/messages/${selectedCommunity.id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setMessages(res.data))
      .catch(() => setMessages([]));
    setLoadingDetails(false);
  }, [selectedCommunity, token]);

  const myCommunityIds = new Set(myCommunities.map(c => c.id));
  const filteredAll = allCommunities.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.description && c.description.toLowerCase().includes(search.toLowerCase()))
  );
  const filteredMine = myCommunities.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.description && c.description.toLowerCase().includes(search.toLowerCase()))
  );

  const getMyCommunityRole = () => {
    if (!user || !members) return '';
    const me = members.find(m => m.email === user.email);
    return me?.role || '';
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    setActionLoading(true);
    try {
      await axios.post(`/api/community/${selectedCommunity.id}/messages`, { text: messageInput }, { headers: { Authorization: `Bearer ${token}` } });
      setMessageInput("");
      // Yeniden yükle
      axios.get(`/api/community/messages/${selectedCommunity.id}`, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => setMessages(res.data));
    } catch (err) {}
    setActionLoading(false);
  };

  const handleRemoveMember = async (userId) => {
    setActionLoading(true);
    try {
      await axios.post(`/api/community/${selectedCommunity.id}/members/${userId}/remove`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setMembers(members.filter(m => m.userId !== userId));
    } catch (err) {}
    setActionLoading(false);
  };

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    if (!announcementTitle.trim() || !announcementContent.trim()) return;
    setActionLoading(true);
    try {
      await axios.post(`/api/community/${selectedCommunity.id}/announcement`, { title: announcementTitle, content: announcementContent }, { headers: { Authorization: `Bearer ${token}` } });
      setAnnouncementTitle("");
      setAnnouncementContent("");
      // Yeniden yükle
      axios.get(`/api/community/${selectedCommunity.id}/announcements`, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => setAnnouncements(res.data));
    } catch (err) {}
    setActionLoading(false);
  };

  const handleDeleteAnnouncement = async (announcementId) => {
    setActionLoading(true);
    try {
      await axios.delete(`/api/community/${selectedCommunity.id}/announcement/${announcementId}`, { headers: { Authorization: `Bearer ${token}` } });
      setAnnouncements(announcements.filter(a => a.id !== announcementId));
    } catch (err) {}
    setActionLoading(false);
  };

  // Tüm kullanıcıları çek (admin/owner için)
  useEffect(() => {
    if (!(['admin', 'owner', 'moderator'].includes(getMyCommunityRole()) || role === 'admin')) return;
    setUsersLoading(true);
    axios.get('/api/auth/users', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setAllUsers(res.data))
      .catch(() => setAllUsers([]))
      .finally(() => setUsersLoading(false));
  }, [role, selectedCommunity, getMyCommunityRole, token]);

  const handleAddUserToCommunity = async (e) => {
    e.preventDefault();
    if (!selectedUserToAdd) return;
    setInviteLoading(true);
    setInviteError("");
    try {
      await axios.post(`/api/community/${selectedCommunity.id}/invite`, { userId: selectedUserToAdd.id }, { headers: { Authorization: `Bearer ${token}` } });
      setSelectedUserToAdd(null);
      // Üyeleri güncelle
      axios.get(`/api/community/${selectedCommunity.id}/members/details`, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => setMembers(res.data));
    } catch (err) {
      setInviteError(err.response?.data?.error || "Ekleme başarısız");
    }
    setInviteLoading(false);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'row', minHeight: '100vh' }}>
      {/* Sol Panel */}
      <Box
        sx={{
          width: 270,
          background: 'linear-gradient(180deg, #232526 0%, #414345 100%)',
          color: 'white',
          p: 0,
          boxShadow: 0,
          borderRadius: 0,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
        }}
      >
        <Box sx={{ p: 3, borderBottom: '1px solid #393e5a', bgcolor: '#232526', borderTopLeftRadius: 24 }}>
          <Typography
            variant="h5"
            fontWeight={900}
            className="orbitron-header"
            sx={{ mb: 2 }}
          >
            Topluluklar
          </Typography>
          {(role === 'admin' || role === 'owner') && (
            <Card variant="outlined" sx={{ mb: 2, p: 2, boxShadow: 0, bgcolor: 'rgba(255,255,255,0.04)', border: '1px solid #393e5a', borderRadius: 2 }}>
              <form onSubmit={handleCreate}>
                <Stack spacing={2}>
                  <TextField
                    label="Topluluk Adı *"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                    size="small"
                    InputProps={{ style: { color: '#fff' } }}
                    InputLabelProps={{ style: { color: '#bfc0c0' } }}
                    sx={{ bgcolor: '#232526', borderRadius: 2, color: '#fff', '& .MuiInputBase-input::placeholder': { color: '#bfc0c0', opacity: 1 } }}
                  />
                  <TextField
                    label="Açıklama"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    size="small"
                    InputProps={{ style: { color: '#fff' } }}
                    InputLabelProps={{ style: { color: '#bfc0c0' } }}
                    sx={{ bgcolor: '#232526', borderRadius: 2, color: '#fff', '& .MuiInputBase-input::placeholder': { color: '#bfc0c0', opacity: 1 } }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    startIcon={<AddIcon />}
                    disabled={loading || !name}
                    fullWidth
                    sx={{ borderRadius: 2 }}
                  >
                    {loading ? <CircularProgress size={20} /> : 'Topluluk Oluştur'}
                  </Button>
                </Stack>
              </form>
            </Card>
          )}
          <TextField
            label="Topluluklarda Ara"
            value={search}
            onChange={e => setSearch(e.target.value)}
            size="small"
            fullWidth
            InputProps={{ style: { color: '#fff' } }}
            InputLabelProps={{ style: { color: '#bfc0c0' } }}
            sx={{ mt: 1, mb: 2 }}
          />
        </Box>
        <Divider sx={{ bgcolor: '#393e5a' }} />
        <Box sx={{ p: 3, flex: 1, overflowY: 'auto', bgcolor: '#232526', borderBottomRightRadius: 24, borderBottomLeftRadius: 0 }}>
          <Typography
            variant="subtitle1"
            fontWeight={900}
            className="orbitron-header"
            mb={1}
            sx={{ letterSpacing: 0.5 }}
          >
            Topluluklarım
          </Typography>
          <List>
            {filteredMine.length === 0 ? (
              <Typography color="#bfc0c0">Henüz topluluğunuz yok.</Typography>
            ) : (
              filteredMine.map(c => (
                <ListItem
                  key={c.id}
                  button
                  selected={selectedCommunity && selectedCommunity.id === c.id}
                  onClick={() => setSelectedCommunity(c)}
                  sx={{
                    borderRadius: 2,
                    mb: 1,
                    bgcolor: selectedCommunity && selectedCommunity.id === c.id ? 'rgba(255,255,255,0.10)' : 'transparent',
                    boxShadow: selectedCommunity && selectedCommunity.id === c.id ? 2 : 0,
                    color: 'white',
                    transition: 'background 0.2s',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
                  }}
                >
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: '#4a4e69', color: 'white' }}>
                      <GroupsIcon />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={<Typography fontWeight={700} color="white">{c.name}</Typography>}
                    secondary={<Typography color="#bfc0c0">{c.description}</Typography>}
                  />
                  <Button
                    variant="outlined"
                    color="error"
                    size="small"
                    endIcon={<ExitToAppIcon />}
                    onClick={e => { e.stopPropagation(); handleLeave(c.id); }}
                    sx={{ borderRadius: 2, color: '#e63946', borderColor: '#e63946' }}
                  >
                    Çık
                  </Button>
                </ListItem>
              ))
            )}
          </List>
          <Divider sx={{ my: 2, bgcolor: '#393e5a' }} />
          <Typography
            variant="subtitle1"
            fontWeight={900}
            className="neon-text"
            mb={1}
            sx={{ letterSpacing: 0.5 }}
          >
            Tüm Topluluklar
          </Typography>
          <List>
            {filteredAll.length === 0 ? (
              <Typography color="#bfc0c0">Topluluk bulunamadı.</Typography>
            ) : (
              filteredAll.map(c => (
                <ListItem
                  key={c.id}
                  button
                  selected={selectedCommunity && selectedCommunity.id === c.id}
                  onClick={() => setSelectedCommunity(c)}
                  sx={{
                    borderRadius: 2,
                    mb: 1,
                    bgcolor: selectedCommunity && selectedCommunity.id === c.id ? 'rgba(255,255,255,0.10)' : 'transparent',
                    boxShadow: selectedCommunity && selectedCommunity.id === c.id ? 2 : 0,
                    color: 'white',
                    transition: 'background 0.2s',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
                  }}
                >
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: '#4a4e69', color: 'white' }}>
                      <GroupsIcon />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={<Typography fontWeight={700} color="white">{c.name}</Typography>}
                    secondary={<Typography color="#bfc0c0">{c.description}</Typography>}
                  />
                  {myCommunityIds.has(c.id) ? (
                    <Button variant="contained" color="success" size="small" disabled sx={{ borderRadius: 2 }}>
                      Üye
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      onClick={e => { e.stopPropagation(); handleJoin(c.id); }}
                      sx={{ borderRadius: 2 }}
                    >
                      Katıl
                    </Button>
                  )}
                </ListItem>
              ))
            )}
          </List>
        </Box>
      </Box>
      {/* Orta Panel */}
      <Box sx={{ flex: 1, minWidth: 0, bgcolor: '#18191A', display: 'flex', flexDirection: 'column' }}>
        {selectedCommunity ? (
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ p: 3, bgcolor: '#232526', borderBottom: '1px solid #393e5a', borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
              <Typography
                variant="h4"
                fontWeight={900}
                className="orbitron-header"
                sx={{
                  letterSpacing: 1.5,
                  mb: 0.5
                }}
              >
                {selectedCommunity.name}
              </Typography>
              <Typography
                variant="body1"
                sx={{
                  color: '#bfc0c0',
                  fontFamily: 'Montserrat, sans-serif',
                  mt: 1,
                }}
              >
                {selectedCommunity.description}
              </Typography>
            </Box>
            <Tabs value={tab} onChange={(_, v) => setTab(v)}
              indicatorColor="primary"
              textColor="primary"
              sx={{ bgcolor: '#232526', borderBottom: '1px solid #393e5a', px: 3 }}
            >
              <Tab label={<span className="neon-text">Sohbet</span>} />
              <Tab label={<span className="neon-text">Üyeler</span>} />
              <Tab label={<span className="neon-text">Duyurular</span>} />
            </Tabs>
            <Box sx={{ flex: 1, overflowY: 'auto', p: 3, bgcolor: '#232526', borderBottomRightRadius: 24, borderBottomLeftRadius: 0 }}>
              {tab === 0 && (
                <Box>
                  <Typography
                    variant="h6"
                    fontWeight={900}
                    mb={2}
                    className="neon-text"
                  >
                    Sohbet
                  </Typography>
                  {/* Mesajlar listesi */}
                  {messages.length === 0 ? (
                    <Typography color="#bfc0c0">Henüz mesaj yok.</Typography>
                  ) : (
                    <List>
                      {messages.map(msg => (
                        <ListItem key={msg.id} alignItems="flex-start">
                          <ListItemAvatar>
                            <Avatar>{msg.senderName ? msg.senderName[0] : '?'}</Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            primary={<Typography fontWeight={700} color="white">{msg.senderName || 'Kullanıcı'}</Typography>}
                            secondary={<Typography color="#bfc0c0">{msg.text}</Typography>}
                          />
                        </ListItem>
                      ))}
                    </List>
                  )}
                  {/* Mesaj gönderme alanı */}
                  {(['admin', 'owner', 'moderator', 'member'].includes(getMyCommunityRole()) || role === 'admin') && (
                    <Box component="form" sx={{ mt: 2, display: 'flex', gap: 1 }} onSubmit={handleSendMessage}>
                      <TextField size="small" placeholder="Mesaj yaz..." fullWidth value={messageInput} onChange={e => setMessageInput(e.target.value)} disabled={actionLoading}
                        InputProps={{ style: { color: '#fff' } }}
                        InputLabelProps={{ style: { color: '#bfc0c0' } }}
                        sx={{ bgcolor: '#232526', borderRadius: 2, color: '#fff', '& .MuiInputBase-input::placeholder': { color: '#bfc0c0', opacity: 1 } }}
                      />
                      <Button variant="contained" color="primary" type="submit" disabled={actionLoading || !messageInput.trim()} sx={{ borderRadius: 2 }}>
                        {actionLoading ? '...' : 'Gönder'}
                      </Button>
                    </Box>
                  )}
                </Box>
              )}
              {tab === 1 && (
                <Box>
                  <Typography
                    variant="h6"
                    fontWeight={900}
                    mb={2}
                    className="neon-text"
                  >
                    Üyeler
                  </Typography>
                  {(['admin', 'owner', 'moderator'].includes(getMyCommunityRole()) || role === 'admin') && (
                    <>
                      <Box component="form" sx={{ mb: 2, display: 'flex', gap: 1, alignItems: 'center' }} onSubmit={handleAddUserToCommunity}>
                        <Autocomplete
                          options={allUsers.filter(u => !members.some(m => m.userId === u.id))}
                          getOptionLabel={option => `${option.name} (${option.email})`}
                          loading={usersLoading}
                          value={selectedUserToAdd}
                          onChange={(_, value) => setSelectedUserToAdd(value)}
                          sx={{ width: 300 }}
                          renderInput={params => <TextField {...params} label="Kullanıcı seç" size="small" />}
                        />
                        <Button variant="contained" color="primary" type="submit" disabled={inviteLoading || !selectedUserToAdd}>{inviteLoading ? '...' : 'Ekle'}</Button>
                      </Box>
                      {inviteError && <Typography color="error" variant="body2">{inviteError}</Typography>}
                    </>
                  )}
                  {members.length === 0 ? (
                    <Typography color="#bfc0c0">Henüz üye yok.</Typography>
                  ) : (
                    <List>
                      {members.map(m => (
                        <ListItem key={m.userId} secondaryAction={
                          (['admin', 'owner', 'moderator'].includes(getMyCommunityRole()) || role === 'admin') && m.role !== 'owner' && (
                            <Button color="error" size="small" onClick={() => handleRemoveMember(m.userId)} disabled={actionLoading} sx={{ borderRadius: 2 }}>Çıkar</Button>
                          )
                        }>
                          <ListItemAvatar>
                            <Avatar>{m.name ? m.name[0] : '?'}</Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            primary={<Typography fontWeight={700} color="white">{m.name || m.email}</Typography>}
                            secondary={<Typography color="#bfc0c0">{m.role}</Typography>}
                          />
                        </ListItem>
                      ))}
                    </List>
                  )}
                </Box>
              )}
              {tab === 2 && (
                <Box>
                  <Typography
                    variant="h6"
                    fontWeight={900}
                    mb={2}
                    className="neon-text"
                  >
                    Duyurular
                  </Typography>
                  {(['admin', 'owner', 'moderator'].includes(getMyCommunityRole()) || role === 'admin') && (
                    <Box component="form" sx={{ mb: 2, display: 'flex', gap: 1 }} onSubmit={handleAddAnnouncement}>
                      <TextField size="small" placeholder="Duyuru başlığı" value={announcementTitle} onChange={e => setAnnouncementTitle(e.target.value)} disabled={actionLoading}
                        InputProps={{ style: { color: '#fff' } }}
                        InputLabelProps={{ style: { color: '#bfc0c0' } }}
                        sx={{ flex: 1, bgcolor: '#232526', borderRadius: 2, color: '#fff', '& .MuiInputBase-input::placeholder': { color: '#bfc0c0', opacity: 1 } }}
                      />
                      <TextField size="small" placeholder="Duyuru içeriği" value={announcementContent} onChange={e => setAnnouncementContent(e.target.value)} disabled={actionLoading}
                        InputProps={{ style: { color: '#fff' } }}
                        InputLabelProps={{ style: { color: '#bfc0c0' } }}
                        sx={{ flex: 2, bgcolor: '#232526', borderRadius: 2, color: '#fff', '& .MuiInputBase-input::placeholder': { color: '#bfc0c0', opacity: 1 } }}
                      />
                      <Button variant="contained" color="primary" type="submit" disabled={actionLoading || !announcementTitle.trim() || !announcementContent.trim()}>{actionLoading ? '...' : 'Ekle'}</Button>
                    </Box>
                  )}
                  {announcements.length === 0 ? (
                    <Typography color="#bfc0c0">Henüz duyuru yok.</Typography>
                  ) : (
                    <List>
                      {announcements.map(a => (
                        <ListItem key={a.id} secondaryAction={
                          (['admin', 'owner', 'moderator'].includes(getMyCommunityRole()) || role === 'admin') && (
                            <Button color="error" size="small" onClick={() => handleDeleteAnnouncement(a.id)} disabled={actionLoading} sx={{ borderRadius: 2 }}>Sil</Button>
                          )
                        }>
                          <ListItemText
                            primary={<Typography fontWeight={700} color="white">{a.title}</Typography>}
                            secondary={<Typography color="#bfc0c0">{a.content}</Typography>}
                          />
                        </ListItem>
                      ))}
                    </List>
                  )}
                </Box>
              )}
            </Box>
          </Box>
        ) : (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.disabled', bgcolor: '#232526', borderRadius: 3 }}>
            <Typography variant="h6">Bir topluluk seçin veya oluşturun.</Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default CommunityList; 