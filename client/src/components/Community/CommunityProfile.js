import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Card, CardContent, Typography, List, ListItem, ListItemText, Chip, Divider, CircularProgress, MenuItem, Select, FormControl, InputLabel, IconButton, Button, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Autocomplete } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import Chat from '../Messaging/Chat';
import FileUpload from '../FileSharing/FileUpload';
import MeetingScheduler from './MeetingScheduler';
import { db } from '../../firebase/firebaseConfig';
import { ref as dbRef, push, onValue, serverTimestamp, remove } from 'firebase/database';
import Snackbar from '@mui/material/Snackbar';

const roleLabels = {
  owner: 'Kurucu',
  member: 'Üye',
  moderator: 'Moderatör',
};
const roleOptions = [
  { value: 'owner', label: 'Kurucu' },
  { value: 'moderator', label: 'Moderatör' },
  { value: 'member', label: 'Üye' },
];

const CommunityProfile = ({ token }) => {
  const { id } = useParams();
  const [community, setCommunity] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [myRole, setMyRole] = useState('');
  const navigate = useNavigate();
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editImage, setEditImage] = useState('');
  // Duyurular
  const [announcements, setAnnouncements] = useState([]);
  const [annLoading, setAnnLoading] = useState(false);
  const [annError, setAnnError] = useState('');
  const [annSuccess, setAnnSuccess] = useState('');
  const [newAnnTitle, setNewAnnTitle] = useState('');
  const [newAnnContent, setNewAnnContent] = useState('');
  const [editAnn, setEditAnn] = useState(null);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');

  const fetchAnnouncements = async () => {
    setAnnLoading(true);
    setAnnError('');
    try {
      const res = await axios.get(`/api/community/${id}/announcements`, { headers: { Authorization: `Bearer ${token}` } });
      setAnnouncements(res.data);
    } catch (err) {
      setAnnError('Duyurular yüklenemedi: ' + (err.response?.data?.error || err.message));
    }
    setAnnLoading(false);
  };

  useEffect(() => { fetchAnnouncements(); }, [id, token]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [commRes, memRes] = await Promise.all([
          axios.get(`/api/community/all`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`/api/community/${id}/members/details`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        const comm = commRes.data.find(c => c.id === id);
        setCommunity(comm);
        setMembers(memRes.data);
        // Kendi rolünü bul
        const me = memRes.data.find(m => m.email === JSON.parse(atob(token.split('.')[1])).email);
        setMyRole(me?.role || '');
        setEditName(comm?.name || '');
        setEditDesc(comm?.description || '');
        setEditImage(comm?.image || '');
      } catch (err) {
        setError('Topluluk bilgileri yüklenemedi');
      }
      setLoading(false);
    };
    fetchData();
  }, [id, token]);

  // Tüm kullanıcıları çek (sadece owner/admin/moderatör görür)
  useEffect(() => {
    if (!(myRole === 'owner' || myRole === 'admin' || myRole === 'moderator')) return;
    axios.get('/api/auth/users', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setAllUsers(res.data))
      .catch(() => setAllUsers([]));
  }, [token, myRole]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await axios.patch(`/api/community/${id}/members/${userId}/role`, { role: newRole }, { headers: { Authorization: `Bearer ${token}` } });
      setMembers(members => members.map(m => m.userId === userId ? { ...m, role: newRole } : m));
    } catch (err) {
      alert('Rol güncellenemedi');
    }
  };

  const handleRemove = async (userId) => {
    if (!window.confirm('Bu üyeyi topluluktan çıkarmak istediğinize emin misiniz?')) return;
    try {
      await axios.post(`/api/community/${id}/members/${userId}/remove`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setMembers(members => members.filter(m => m.userId !== userId));
    } catch (err) {
      alert('Üye çıkarılamadı');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await axios.patch(`/api/community/${id}`, { name: editName, description: editDesc, image: editImage }, { headers: { Authorization: `Bearer ${token}` } });
      setCommunity(c => ({ ...c, name: editName, description: editDesc, image: editImage }));
      setEditMode(false);
    } catch (err) {
      alert('Güncelleme başarısız');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Topluluğu silmek istediğinize emin misiniz? Bu işlem geri alınamaz!')) return;
    try {
      await axios.delete(`/api/community/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      navigate('/communities');
    } catch (err) {
      alert('Topluluk silinemedi');
    }
  };

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    if (!newAnnTitle.trim() || !newAnnContent.trim()) return;
    try {
      await axios.post(`/api/community/${id}/announcement`, { title: newAnnTitle, content: newAnnContent }, { headers: { Authorization: `Bearer ${token}` } });
      setAnnSuccess('Duyuru eklendi.');
      setNewAnnTitle(''); setNewAnnContent('');
      fetchAnnouncements();
    } catch (err) {
      setAnnError('Duyuru eklenemedi: ' + (err.response?.data?.error || err.message));
    }
  };
  const handleDeleteAnnouncement = async (annId) => {
    if (!window.confirm('Duyuruyu silmek istediğinize emin misiniz?')) return;
    try {
      await axios.delete(`/api/community/${id}/announcement/${annId}`, { headers: { Authorization: `Bearer ${token}` } });
      setAnnSuccess('Duyuru silindi.');
      fetchAnnouncements();
    } catch (err) {
      setAnnError('Duyuru silinemedi: ' + (err.response?.data?.error || err.message));
    }
  };
  const handleEditAnnouncement = async (e) => {
    e.preventDefault();
    if (!editAnn?.title.trim() || !editAnn?.content.trim()) return;
    try {
      await axios.patch(`/api/community/${id}/announcement/${editAnn.id}`, { title: editAnn.title, content: editAnn.content }, { headers: { Authorization: `Bearer ${token}` } });
      setAnnSuccess('Duyuru güncellendi.');
      setEditAnn(null);
      fetchAnnouncements();
    } catch (err) {
      setAnnError('Duyuru güncellenemedi: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    setAddLoading(true);
    setAddError('');
    try {
      await axios.post(`/api/community/${id}/invite`, { userId: selectedUser.id }, { headers: { Authorization: `Bearer ${token}` } });
      setMembers(members => [...members, { userId: selectedUser.id, displayName: selectedUser.name, email: selectedUser.email, role: 'member' }]);
      setAddMemberOpen(false);
      setSelectedUser(null);
    } catch (err) {
      setAddError(err.response?.data?.error || 'Kullanıcı eklenemedi');
    }
    setAddLoading(false);
  };

  if (loading) return <Box display="flex" justifyContent="center" mt={4}><CircularProgress /></Box>;
  if (error) return <Box color="error.main" textAlign="center" mt={4}>{error}</Box>;
  if (!community) return <Box textAlign="center" mt={4}>Topluluk bulunamadı.</Box>;

  return (
    <Box maxWidth={600} mx="auto" mt={4}>
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Typography variant="h5" fontWeight={700} gutterBottom>{community.name}</Typography>
            {(myRole === 'owner' || myRole === 'admin' || myRole === 'moderator') && (
              <Box>
                <Button variant="outlined" size="small" sx={{ mr: 1 }} onClick={() => setEditMode(e => !e)}>{editMode ? 'İptal' : 'Ayarlar'}</Button>
                {myRole === 'owner' && (
                  <Button variant="contained" color="error" size="small" onClick={handleDelete}>Sil</Button>
                )}
              </Box>
            )}
          </Box>
          {editMode && (myRole === 'owner' || myRole === 'admin' || myRole === 'moderator') && (
            <Box component="form" onSubmit={handleUpdate} sx={{ mb: 2, mt: 1, bgcolor: '#f5f5f5', borderRadius: 2, p: 2 }}>
              <TextField label="Topluluk Adı" value={editName} onChange={e => setEditName(e.target.value)} fullWidth margin="normal" required />
              <TextField label="Açıklama" value={editDesc} onChange={e => setEditDesc(e.target.value)} fullWidth margin="normal" multiline minRows={2} />
              <TextField label="Görsel URL" value={editImage} onChange={e => setEditImage(e.target.value)} fullWidth margin="normal" />
              <Box mt={1} mb={2}>
                <FileUpload
                  roomId={`community-logos/${community.id}`}
                  user={{ displayName: community.name, email: '', uid: community.id }}
                  onUpload={url => setEditImage(url)}
                />
                <Typography variant="caption" color="text.secondary">Yüklediğiniz görselin linki otomatik olarak yukarıya yazılır.</Typography>
              </Box>
              <Button type="submit" variant="contained" color="primary" sx={{ mt: 1 }}>Kaydet</Button>
            </Box>
          )}
          {community.image && <Box mb={2}><img src={community.image} alt="Topluluk" style={{ maxWidth: 120, borderRadius: 8 }} /></Box>}
          <Typography color="text.secondary" mb={2}>{community.description}</Typography>
          <Typography variant="subtitle1" fontWeight={600} mb={1}>Üyeler</Typography>
          {/* Üye Ekle butonu (sadece owner/admin/moderatör) */}
          {(myRole === 'owner' || myRole === 'admin' || myRole === 'moderator') && (
            <Button variant="contained" color="primary" size="small" sx={{ mb: 2 }} onClick={() => setAddMemberOpen(true)}>
              Üye Ekle
            </Button>
          )}
          {/* Üye Ekle Dialogu */}
          <Dialog open={addMemberOpen} onClose={() => { setAddMemberOpen(false); setSelectedUser(null); setAddError(''); }}>
            <DialogTitle>Topluluğa Üye Ekle</DialogTitle>
            <form onSubmit={handleAddMember}>
              <DialogContent>
                <Autocomplete
                  options={allUsers.filter(u => !members.some(m => m.userId === u.id))}
                  getOptionLabel={u => u.name ? `${u.name} (${u.email})` : u.email}
                  value={selectedUser}
                  onChange={(_, v) => setSelectedUser(v)}
                  renderInput={params => <TextField {...params} label="Kullanıcı seç" required />}
                  sx={{ minWidth: 300, mb: 2 }}
                />
                {addError && <Typography color="error" variant="body2">{addError}</Typography>}
              </DialogContent>
              <DialogActions>
                <Button onClick={() => { setAddMemberOpen(false); setSelectedUser(null); setAddError(''); }}>İptal</Button>
                <Button type="submit" variant="contained" color="primary" disabled={addLoading || !selectedUser}>
                  {addLoading ? 'Ekleniyor...' : 'Ekle'}
                </Button>
              </DialogActions>
            </form>
          </Dialog>
          <List>
            {members.map((m, i) => (
              <React.Fragment key={m.userId}>
                <ListItem key={m.userId} alignItems="flex-start">
                  <ListItemText
                    primary={<span>{m.displayName || m.email}</span>}
                    secondary={m.email}
                  />
                  {/* Rol değiştirme veya gösterme */}
                  {myRole === 'owner' && m.role !== 'owner' ? (
                    <FormControl size="small" sx={{ minWidth: 120, ml: 2 }}>
                      <InputLabel>Rol</InputLabel>
                      <Select
                        value={m.role}
                        label="Rol"
                        onChange={e => handleRoleChange(m.userId, e.target.value)}
                      >
                        {roleOptions.filter(opt => opt.value !== 'owner').map(opt => (
                          <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  ) : myRole === 'moderator' && m.role === 'member' ? (
                    <FormControl size="small" sx={{ minWidth: 120, ml: 2 }}>
                      <InputLabel>Rol</InputLabel>
                      <Select
                        value={m.role}
                        label="Rol"
                        onChange={e => handleRoleChange(m.userId, e.target.value)}
                      >
                        <MenuItem value="member">Üye</MenuItem>
                        <MenuItem value="moderator">Moderatör</MenuItem>
                      </Select>
                    </FormControl>
                  ) : (
                    <Chip label={roleLabels[m.role] || m.role} color={m.role === 'owner' ? 'primary' : m.role === 'moderator' ? 'secondary' : 'default'} sx={{ ml: 2 }} />
                  )}
                  {/* Üye çıkarma butonu */}
                  {(myRole === 'owner' || (myRole === 'moderator' && m.role === 'member')) && m.email !== JSON.parse(atob(token.split('.')[1])).email && (
                    <IconButton color="error" sx={{ ml: 1 }} onClick={() => handleRemove(m.userId)}>
                      <DeleteIcon />
                    </IconButton>
                  )}
                </ListItem>
                {i < members.length - 1 && <Divider component="li" key={`divider-${m.userId}`} />}
              </React.Fragment>
            ))}
          </List>
        </CardContent>
      </Card>
      {/* Topluluk duyuruları */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight={700} gutterBottom>Duyurular</Typography>
          {(myRole === 'owner' || myRole === 'admin' || myRole === 'moderator') && !editAnn && (
            <Box component="form" onSubmit={handleAddAnnouncement} mb={2} display="flex" gap={1} flexDirection="column">
              <TextField
                value={newAnnTitle}
                onChange={e => setNewAnnTitle(e.target.value)}
                label="Başlık"
                fullWidth
                size="small"
                sx={{ mb: 1 }}
              />
              <TextField
                value={newAnnContent}
                onChange={e => setNewAnnContent(e.target.value)}
                label="İçerik"
                fullWidth
                size="small"
                multiline
                minRows={2}
              />
              <Button type="submit" variant="contained">Ekle</Button>
            </Box>
          )}
          {editAnn && (
            <Box component="form" onSubmit={handleEditAnnouncement} mb={2} display="flex" gap={1} flexDirection="column">
              <TextField
                value={editAnn.title}
                onChange={e => setEditAnn(a => ({ ...a, title: e.target.value }))}
                label="Başlık"
                fullWidth
                size="small"
                sx={{ mb: 1 }}
              />
              <TextField
                value={editAnn.content}
                onChange={e => setEditAnn(a => ({ ...a, content: e.target.value }))}
                label="İçerik"
                fullWidth
                size="small"
                multiline
                minRows={2}
              />
              <Box display="flex" gap={1}>
                <Button type="submit" variant="contained">Kaydet</Button>
                <Button variant="outlined" color="error" onClick={() => setEditAnn(null)}>İptal</Button>
              </Box>
            </Box>
          )}
          {annLoading ? <CircularProgress /> : annError ? <Typography color="error">{annError}</Typography> : announcements.length === 0 ? (
            <Typography color="text.secondary">Henüz duyuru yok.</Typography>
          ) : (
            <List>
              {announcements.map(a => (
                <ListItem key={a.id} alignItems="flex-start" secondaryAction={
                  (myRole === 'owner' || myRole === 'admin' || myRole === 'moderator') && !a.deleted && (
                    <>
                      <IconButton color="primary" onClick={() => setEditAnn({ ...a })}>Düzenle</IconButton>
                      <IconButton color="error" onClick={() => handleDeleteAnnouncement(a.id)}><DeleteIcon /></IconButton>
                    </>
                  )
                }>
                  <ListItemText
                    primary={<span style={{ fontWeight: 600 }}>{a.title}</span>}
                    secondary={<span>{a.content}<br />Ekleyen: {a.createdBy || '-'} • {a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}{a.deleted && <Chip label="Silinmiş" color="error" size="small" sx={{ ml: 1 }} />}</span>}
                  />
                </ListItem>
              ))}
            </List>
          )}
          <Snackbar open={!!annSuccess} autoHideDuration={3000} onClose={() => setAnnSuccess('')} message={annSuccess} />
          <Snackbar open={!!annError} autoHideDuration={4000} onClose={() => setAnnError('')} message={annError} color="error" />
        </CardContent>
      </Card>
      {/* Topluluk içi chat */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight={700} gutterBottom>Topluluk Sohbeti</Typography>
          <Chat chatId={community.id} user={{
            displayName: members.find(m => m.email === JSON.parse(atob(token.split('.')[1])).email)?.displayName || JSON.parse(atob(token.split('.')[1])).email,
            email: JSON.parse(atob(token.split('.')[1])).email,
            uid: members.find(m => m.email === JSON.parse(atob(token.split('.')[1])).email)?.userId || JSON.parse(atob(token.split('.')[1])).email
          }} />
        </CardContent>
      </Card>
      {/* Topluluk içi dosya paylaşımı */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight={700} gutterBottom>Dosya Paylaşımı</Typography>
          <FileUpload roomId={community.id} user={{
            displayName: members.find(m => m.email === JSON.parse(atob(token.split('.')[1])).email)?.displayName || JSON.parse(atob(token.split('.')[1])).email,
            email: JSON.parse(atob(token.split('.')[1])).email,
            uid: members.find(m => m.email === JSON.parse(atob(token.split('.')[1])).email)?.userId || JSON.parse(atob(token.split('.')[1])).email
          }} />
        </CardContent>
      </Card>
      {/* Topluluk içi toplantılar */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight={700} gutterBottom>Toplantılar</Typography>
          <MeetingScheduler token={token} communities={[community]} />
        </CardContent>
      </Card>
    </Box>
  );
};

export default CommunityProfile; 