import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Tabs, Tab, CircularProgress, Alert, Button, Stack, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Chip, Avatar, Divider, List, ListItem, ListItemText } from '@mui/material';
import axios from 'axios';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SecurityIcon from '@mui/icons-material/Security';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RestoreIcon from '@mui/icons-material/Restore';
import Snackbar from '@mui/material/Snackbar';

const AdminPanel = ({ token, user }) => {
  const [tab, setTab] = useState(0);
  const [users, setUsers] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCommunity, setSelectedCommunity] = useState(null);
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [removeDialog, setRemoveDialog] = useState({ open: false, userId: null });
  const [showMessages, setShowMessages] = useState(false);
  const [messages, setMessages] = useState([]);
  const [editDialog, setEditDialog] = useState({ open: false, messageId: null, text: '' });
  const [confirmDialog, setConfirmDialog] = useState({ open: false, action: '', userId: null, userName: '' });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [activityTabUser, setActivityTabUser] = useState(null);
  const [userLogs, setUserLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState('');
  const [modTab, setModTab] = useState(0);
  const [files, setFiles] = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [fileActionMsg, setFileActionMsg] = useState('');
  const [fileActionError, setFileActionError] = useState('');
  const [modRefresh, setModRefresh] = useState(false);
  const [modMsgTab, setModMsgTab] = useState(0);
  const [allMessages, setAllMessages] = useState([]);
  const [msgActionMsg, setMsgActionMsg] = useState('');
  const [msgActionError, setMsgActionError] = useState('');
  const [msgRefresh, setMsgRefresh] = useState(false);
  const [settings, setSettings] = useState({});
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [maintenanceMsg, setMaintenanceMsg] = useState('');
  const [sysAnns, setSysAnns] = useState([]);
  const [sysAnnLoading, setSysAnnLoading] = useState(false);
  const [sysAnnError, setSysAnnError] = useState('');
  const [sysAnnSuccess, setSysAnnSuccess] = useState('');
  const [newSysAnnTitle, setNewSysAnnTitle] = useState('');
  const [newSysAnnContent, setNewSysAnnContent] = useState('');
  const [editSysAnn, setEditSysAnn] = useState(null);
  const [allMessagesLoading, setAllMessagesLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [editCommunity, setEditCommunity] = useState(null);
  const [editCommunityName, setEditCommunityName] = useState('');
  const [editCommunityDesc, setEditCommunityDesc] = useState('');
  const [editCommunityLoading, setEditCommunityLoading] = useState(false);
  const [editCommunityError, setEditCommunityError] = useState('');
  const [deleteCommunityDialog, setDeleteCommunityDialog] = useState({ open: false, id: null, name: '' });
  const [deleteCommunityLoading, setDeleteCommunityLoading] = useState(false);
  const [deleteCommunityMsg, setDeleteCommunityMsg] = useState('');

  const fetchSettings = async () => {
    setSettingsLoading(true);
    try {
      const res = await axios.get('/api/auth/system/settings');
      setSettings(res.data);
    } catch (err) {
      setSettingsError('Ayarlar yüklenemedi: ' + (err.response?.data?.error || err.message));
    }
    setSettingsLoading(false);
  };

  useEffect(() => { fetchSettings(); }, []);

  const handleToggleMaintenance = async () => {
    try {
      await axios.post('/api/auth/system/maintenance', { enabled: !settings.maintenance }, { headers: { Authorization: `Bearer ${token}` } });
      setMaintenanceMsg(`Bakım modu ${!settings.maintenance ? 'aktif' : 'devre dışı'} edildi.`);
      fetchSettings();
    } catch (err) {
      setMaintenanceMsg('Bakım modu değiştirilemedi: ' + (err.response?.data?.error || err.message));
    }
  };

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    Promise.all([
      axios.get('/api/auth/users', { headers: { Authorization: `Bearer ${token}` } }),
      axios.get('/api/community/all', { headers: { Authorization: `Bearer ${token}` } })
    ])
      .then(([userRes, commRes]) => {
        setUsers(userRes.data);
        setCommunities(commRes.data);
        setLoading(false);
      })
      .catch(err => {
        setError('Veriler yüklenemedi: ' + (err.response?.data?.error || err.message));
        setLoading(false);
      });
  }, [token]);

  const handleBan = async (userId) => {
    try {
      await axios.post('/api/auth/ban', { userId }, { headers: { Authorization: `Bearer ${token}` } });
      setUsers(users => users.map(u => u.id === userId ? { ...u, banned: true } : u));
    } catch (err) {
      alert('Ban işlemi başarısız: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleUnban = async (userId) => {
    try {
      await axios.post('/api/auth/unban', { userId }, { headers: { Authorization: `Bearer ${token}` } });
      setUsers(users => users.map(u => u.id === userId ? { ...u, banned: false } : u));
    } catch (err) {
      alert('Ban kaldırma başarısız: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleAssignMod = async (userId) => {
    try {
      await axios.post('/api/auth/assign-moderator', { userId }, { headers: { Authorization: `Bearer ${token}` } });
      setUsers(users => users.map(u => u.id === userId ? { ...u, role: 'moderator' } : u));
    } catch (err) {
      alert('Moderatör atama başarısız: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleRemoveMod = async (userId) => {
    try {
      await axios.post('/api/auth/remove-moderator', { userId }, { headers: { Authorization: `Bearer ${token}` } });
      setUsers(users => users.map(u => u.id === userId ? { ...u, role: 'user' } : u));
    } catch (err) {
      alert('Moderatörlükten çıkarma başarısız: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleAssignAdmin = async (userId) => {
    try {
      await axios.post('/api/auth/assign-admin', { targetUserId: userId }, { headers: { Authorization: `Bearer ${token}` } });
      setUsers(users => users.map(u => u.id === userId ? { ...u, role: 'admin' } : u));
    } catch (err) {
      alert('Admin atama başarısız: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDeactivate = async (userId) => {
    try {
      await axios.post('/api/auth/deactivate', { userId }, { headers: { Authorization: `Bearer ${token}` } });
      setUsers(users => users.map(u => u.id === userId ? { ...u, status: 'inactive' } : u));
    } catch (err) {
      alert('Devre dışı bırakma başarısız: ' + (err.response?.data?.error || err.message));
    }
  };
  const handleActivate = async (userId) => {
    try {
      await axios.post('/api/auth/activate', { userId }, { headers: { Authorization: `Bearer ${token}` } });
      setUsers(users => users.map(u => u.id === userId ? { ...u, status: 'active' } : u));
    } catch (err) {
      alert('Aktif etme başarısız: ' + (err.response?.data?.error || err.message));
    }
  };
  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Bu kullanıcıyı kalıcı olarak silmek istediğinize emin misiniz?')) return;
    try {
      await axios.post('/api/auth/delete', { userId }, { headers: { Authorization: `Bearer ${token}` } });
      setUsers(users => users.filter(u => u.id !== userId));
    } catch (err) {
      alert('Kullanıcı silinemedi: ' + (err.response?.data?.error || err.message));
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin': return 'error';
      case 'moderator': return 'warning';
      case 'owner': return 'primary';
      default: return 'default';
    }
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'admin': return 'Admin';
      case 'moderator': return 'Moderatör';
      case 'owner': return 'Sahip';
      default: return 'Kullanıcı';
    }
  };

  const fetchMembers = async (communityId) => {
    setMembersLoading(true);
    try {
      const res = await axios.get(`/api/community/${communityId}/members/details`, { headers: { Authorization: `Bearer ${token}` } });
      setMembers(res.data);
    } catch (err) {
      setMembers([]);
    }
    setMembersLoading(false);
  };

  const handleShowMembers = (communityId) => {
    setSelectedCommunity(communityId);
    fetchMembers(communityId);
  };

  const handleRemoveMember = async (communityId, userId) => {
    try {
      await axios.post(`/api/community/${communityId}/members/${userId}/ban`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setMembers(members => members.filter(m => m.userId !== userId));
      setRemoveDialog({ open: false, userId: null });
    } catch (err) {
      alert('Üye çıkarılamadı: ' + (err.response?.data?.error || err.message));
    }
  };

  const fetchMessages = async (communityId) => {
    setMessagesLoading(true);
    try {
      const res = await axios.get(`/api/community_messages/${communityId}`, { headers: { Authorization: `Bearer ${token}` } });
      setMessages(res.data);
    } catch (err) {
      setMessages([]);
    }
    setMessagesLoading(false);
  };

  const handleShowMessages = (communityId) => {
    setShowMessages(communityId);
    fetchMessages(communityId);
  };

  const handleDeleteMessage = async (communityId, messageId) => {
    try {
      await axios.delete(`/api/community/${communityId}/messages/${messageId}`, { headers: { Authorization: `Bearer ${token}` } });
      setMessages(messages => messages.filter(m => m.id !== messageId));
    } catch (err) {
      alert('Mesaj silinemedi: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleEditMessage = async (communityId, messageId, text) => {
    try {
      await axios.patch(`/api/community/${communityId}/messages/${messageId}`, { text }, { headers: { Authorization: `Bearer ${token}` } });
      setMessages(messages => messages.map(m => m.id === messageId ? { ...m, text } : m));
      setEditDialog({ open: false, messageId: null, text: '' });
    } catch (err) {
      alert('Mesaj güncellenemedi: ' + (err.response?.data?.error || err.message));
    }
  };

  // Yeni: Dialog işlemlerini loading ve hata ile yönet
  const handleConfirmAction = async () => {
    setConfirmLoading(true);
    setConfirmError('');
    try {
      switch (confirmDialog.action) {
        case 'ban':
          await handleBan(confirmDialog.userId);
          break;
        case 'unban':
          await handleUnban(confirmDialog.userId);
          break;
        case 'assignMod':
          await handleAssignMod(confirmDialog.userId);
          break;
        case 'removeMod':
          await handleRemoveMod(confirmDialog.userId);
          break;
        case 'assignAdmin':
          await handleAssignAdmin(confirmDialog.userId);
          break;
        default:
          break;
      }
      setConfirmDialog({ open: false, action: '', userId: null, userName: '' });
    } catch (err) {
      setConfirmError(err?.message || 'İşlem başarısız.');
    }
    setConfirmLoading(false);
  };

  const fetchUserLogs = async (userId) => {
    setLogsLoading(true);
    setLogsError('');
    setUserLogs([]);
    try {
      const res = await axios.get(`/api/auth/user-logs/${userId}`, { headers: { Authorization: `Bearer ${token}` } });
      setUserLogs(res.data);
    } catch (err) {
      setLogsError('Aktiviteler yüklenemedi: ' + (err.response?.data?.error || err.message));
    }
    setLogsLoading(false);
  };

  const fetchFiles = async (includeDeleted = false) => {
    setFilesLoading(true);
    try {
      const res = await axios.get(`/api/messaging/files?includeDeleted=${includeDeleted}`, { headers: { Authorization: `Bearer ${token}` } });
      setFiles(res.data);
    } catch (err) {
      setFiles([]);
      setFileActionError('Dosyalar yüklenemedi: ' + (err.response?.data?.error || err.message));
    }
    setFilesLoading(false);
  };

  useEffect(() => { if (tab === 3) fetchFiles(false); }, [tab, modRefresh]);

  const handleDeleteFile = async (fileId) => {
    try {
      await axios.delete(`/api/messaging/file/${fileId}`, { headers: { Authorization: `Bearer ${token}` } });
      setFileActionMsg('Dosya başarıyla silindi.');
      setModRefresh(r => !r);
    } catch (err) {
      setFileActionError('Dosya silinemedi: ' + (err.response?.data?.error || err.message));
    }
  };
  const handleRestoreFile = async (fileId) => {
    try {
      await axios.post(`/api/messaging/file/${fileId}/restore`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setFileActionMsg('Dosya başarıyla geri alındı.');
      setModRefresh(r => !r);
    } catch (err) {
      setFileActionError('Dosya geri alınamadı: ' + (err.response?.data?.error || err.message));
    }
  };

  const fetchAllMessages = async (includeDeleted = false) => {
    setAllMessagesLoading(true);
    try {
      const res = await axios.get(`/api/messaging/all-messages?includeDeleted=${includeDeleted}`, { headers: { Authorization: `Bearer ${token}` } });
      setAllMessages(res.data);
    } catch (err) {
      setAllMessages([]);
      setMsgActionError('Mesajlar yüklenemedi: ' + (err.response?.data?.error || err.message));
    }
    setAllMessagesLoading(false);
  };

  useEffect(() => { if (tab === 3 && modMsgTab === 1) fetchAllMessages(false); }, [tab, modMsgTab, msgRefresh]);

  const handleDeleteMessageMod = async (roomId, messageId) => {
    try {
      await axios.delete(`/api/messaging/${roomId}/${messageId}`, { headers: { Authorization: `Bearer ${token}` } });
      setMsgActionMsg('Mesaj başarıyla silindi.');
      setMsgRefresh(r => !r);
    } catch (err) {
      setMsgActionError('Mesaj silinemedi: ' + (err.response?.data?.error || err.message));
    }
  };
  const handleRestoreMessageMod = async (roomId, messageId) => {
    try {
      await axios.post(`/api/messaging/${roomId}/${messageId}/restore`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setMsgActionMsg('Mesaj başarıyla geri alındı.');
      setMsgRefresh(r => !r);
    } catch (err) {
      setMsgActionError('Mesaj geri alınamadı: ' + (err.response?.data?.error || err.message));
    }
  };

  const fetchSysAnns = async () => {
    setSysAnnLoading(true);
    setSysAnnError('');
    try {
      const res = await axios.get('/api/auth/system/announcements');
      setSysAnns(res.data);
    } catch (err) {
      setSysAnnError('Sistem duyuruları yüklenemedi: ' + (err.response?.data?.error || err.message));
    }
    setSysAnnLoading(false);
  };

  useEffect(() => { if (tab === 4) fetchSysAnns(); }, [tab]);

  const handleAddSysAnn = async (e) => {
    e.preventDefault();
    if (!newSysAnnTitle.trim() || !newSysAnnContent.trim()) return;
    try {
      await axios.post('/api/auth/system/announcement', { title: newSysAnnTitle, content: newSysAnnContent }, { headers: { Authorization: `Bearer ${token}` } });
      setSysAnnSuccess('Duyuru eklendi.');
      setNewSysAnnTitle(''); setNewSysAnnContent('');
      fetchSysAnns();
    } catch (err) {
      setSysAnnError('Duyuru eklenemedi: ' + (err.response?.data?.error || err.message));
    }
  };
  const handleDeleteSysAnn = async (annId) => {
    if (!window.confirm('Duyuruyu silmek istediğinize emin misiniz?')) return;
    try {
      await axios.delete(`/api/auth/system/announcement/${annId}`, { headers: { Authorization: `Bearer ${token}` } });
      setSysAnnSuccess('Duyuru silindi.');
      fetchSysAnns();
    } catch (err) {
      setSysAnnError('Duyuru silinemedi: ' + (err.response?.data?.error || err.message));
    }
  };
  const handleEditSysAnn = async (e) => {
    e.preventDefault();
    if (!editSysAnn?.title.trim() || !editSysAnn?.content.trim()) return;
    try {
      await axios.patch(`/api/auth/system/announcement/${editSysAnn.id}`, { title: editSysAnn.title, content: editSysAnn.content }, { headers: { Authorization: `Bearer ${token}` } });
      setSysAnnSuccess('Duyuru güncellendi.');
      setEditSysAnn(null);
      fetchSysAnns();
    } catch (err) {
      setSysAnnError('Duyuru güncellenemedi: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleEditCommunityOpen = (community) => {
    setEditCommunity(community);
    setEditCommunityName(community.name);
    setEditCommunityDesc(community.description || '');
    setEditCommunityError('');
  };
  const handleEditCommunitySave = async () => {
    setEditCommunityLoading(true);
    setEditCommunityError('');
    try {
      await axios.patch(`/api/community/${editCommunity.id}`, { name: editCommunityName, description: editCommunityDesc }, { headers: { Authorization: `Bearer ${token}` } });
      setCommunities(comms => comms.map(c => c.id === editCommunity.id ? { ...c, name: editCommunityName, description: editCommunityDesc } : c));
      setEditCommunity(null);
      setEditCommunityName('');
      setEditCommunityDesc('');
      setDeleteCommunityMsg('Topluluk güncellendi.');
    } catch (err) {
      setEditCommunityError('Topluluk güncellenemedi: ' + (err.response?.data?.error || err.message));
    }
    setEditCommunityLoading(false);
  };
  const handleDeleteCommunity = async () => {
    setDeleteCommunityLoading(true);
    try {
      await axios.delete(`/api/community/${deleteCommunityDialog.id}`, { headers: { Authorization: `Bearer ${token}` } });
      setCommunities(comms => comms.filter(c => c.id !== deleteCommunityDialog.id));
      setDeleteCommunityDialog({ open: false, id: null, name: '' });
      setDeleteCommunityMsg('Topluluk silindi.');
    } catch (err) {
      setDeleteCommunityMsg('Topluluk silinemedi: ' + (err.response?.data?.error || err.message));
    }
    setDeleteCommunityLoading(false);
  };

  // Topluluk üyeleri yönetimi için yardımcı fonksiyonlar
  const handleSetMemberRole = async (communityId, userId, newRole) => {
    try {
      await axios.patch(`/api/community/${communityId}/members/${userId}/role`, { role: newRole }, { headers: { Authorization: `Bearer ${token}` } });
      setMembers(members => members.map(m => m.userId === userId ? { ...m, role: newRole } : m));
    } catch (err) {
      alert('Rol atanamadı: ' + (err.response?.data?.error || err.message));
    }
  };

  if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
    return <Alert severity="error">Bu sayfaya erişim yetkiniz yok.</Alert>;
  }

  if (loading) return <Box display="flex" justifyContent="center" mt={4}><CircularProgress /></Box>;
  if (error) return <Alert severity="error" sx={{ mt: 4 }}>{error}</Alert>;

  return (
    <Box maxWidth={900} mx="auto" mt={4}>
      <Paper sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="h4" fontWeight={700} mb={3}>Admin Paneli</Typography>
        {/* Bakım Modu ve Sistem Ayarları */}
        {user.role === 'admin' && (
          <Box mb={3} display="flex" alignItems="center" gap={2}>
            <Typography color={settings.maintenance ? 'error' : 'success.main'} fontWeight={600}>
              Bakım Modu: {settingsLoading ? 'Yükleniyor...' : settings.maintenance ? 'AKTİF' : 'Kapalı'}
            </Typography>
            <Button variant="contained" color={settings.maintenance ? 'success' : 'error'} onClick={handleToggleMaintenance} disabled={settingsLoading}>
              {settings.maintenance ? 'Bakım Modunu Kapat' : 'Bakım Modunu Aç'}
            </Button>
          </Box>
        )}
        <Snackbar open={!!maintenanceMsg} autoHideDuration={3000} onClose={() => setMaintenanceMsg('')} message={maintenanceMsg} />
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
          <Tab label="Kullanıcılar" />
          <Tab label="Topluluklar" />
          <Tab label="Kullanıcı Aktiviteleri" />
          <Tab label="İçerik Moderasyonu" />
          <Tab label="Sistem Duyuruları" />
        </Tabs>
        {tab === 0 && (
          <Box>
            <Typography variant="h6" mb={3}>Kullanıcı Yönetimi</Typography>
            <Stack spacing={2}>
              {users.map(u => (
                <Paper key={u.id || u.email} sx={{ p: 3, borderRadius: 2, border: '1px solid #e0e0e0', bgcolor: u.status === 'inactive' ? '#f5f5f5' : 'inherit', opacity: u.status === 'inactive' ? 0.6 : 1 }}>
                  <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Box display="flex" alignItems="center" gap={2}>
                      <Avatar sx={{ bgcolor: u.banned ? 'error.main' : 'primary.main' }}>
                        {u.name?.[0]?.toUpperCase() || u.email[0].toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography variant="h6" fontWeight={600} color={u.status === 'inactive' ? 'text.disabled' : 'inherit'}>
                          {u.name || 'İsimsiz Kullanıcı'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {u.email}
                        </Typography>
                        <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                          <Chip 
                            label={getRoleLabel(u.role)} 
                            color={getRoleColor(u.role)} 
                            size="small" 
                            icon={u.role === 'admin' ? <AdminPanelSettingsIcon /> : u.role === 'moderator' ? <SecurityIcon /> : undefined}
                          />
                          {u.banned && (
                            <Chip 
                              label="Banlı" 
                              color="error" 
                              size="small" 
                              icon={<BlockIcon />}
                            />
                          )}
                          {u.status === 'inactive' && (
                            <Chip label="Devre Dışı" color="default" size="small" />
                          )}
                        </Box>
                      </Box>
                    </Box>
                    <Stack direction="row" spacing={1}>
                      {u.status !== 'inactive' ? (
                        <Button variant="outlined" color="warning" size="small" onClick={() => handleDeactivate(u.id)}>
                          Devre Dışı Bırak
                        </Button>
                      ) : (
                        <Button variant="outlined" color="success" size="small" onClick={() => handleActivate(u.id)}>
                          Aktif Et
                        </Button>
                      )}
                      <Button variant="outlined" color="error" size="small" onClick={() => handleDeleteUser(u.id)}>
                        Sil
                      </Button>
                      {!u.banned ? (
                        <Button 
                          variant="outlined" 
                          color="error" 
                          size="small" 
                          startIcon={<BlockIcon />}
                          onClick={() => setConfirmDialog({ 
                            open: true, 
                            action: 'ban', 
                            userId: u.id, 
                            userName: u.name || u.email 
                          })}
                        >
                          Banla
                        </Button>
                      ) : (
                        <Button 
                          variant="outlined" 
                          color="success" 
                          size="small" 
                          startIcon={<CheckCircleIcon />}
                          onClick={() => setConfirmDialog({ 
                            open: true, 
                            action: 'unban', 
                            userId: u.id, 
                            userName: u.name || u.email 
                          })}
                        >
                          Banı Kaldır
                        </Button>
                      )}
                      {u.role !== 'admin' && u.role !== 'owner' && (
                        <Button 
                          variant="outlined" 
                          color="primary" 
                          size="small" 
                          startIcon={<AdminPanelSettingsIcon />}
                          onClick={() => setConfirmDialog({ 
                            open: true, 
                            action: 'assignAdmin', 
                            userId: u.id, 
                            userName: u.name || u.email 
                          })}
                        >
                          Admin Yap
                        </Button>
                      )}
                      <Button variant="outlined" color="info" size="small" onClick={() => { setActivityTabUser(u); setTab(2); fetchUserLogs(u.id); }}>
                        Aktiviteleri Gör
                      </Button>
                    </Stack>
                  </Box>
                </Paper>
              ))}
            </Stack>
          </Box>
        )}
        {tab === 1 && (
          <Box>
            <Typography variant="h6" mb={2}>Topluluk Listesi</Typography>
            {communities.map(c => (
              <Paper key={c.id} sx={{ p: 2, mb: 2 }}>
                <Typography fontWeight={600}>{c.name}</Typography>
                <Typography variant="body2" color="text.secondary">Açıklama: {c.description}</Typography>
                <Button variant="outlined" size="small" sx={{ mt: 1, mr: 1 }} onClick={() => handleShowMembers(c.id)}>
                  Üyeleri Görüntüle
                </Button>
                {selectedCommunity === c.id && (
                  <Dialog open={!!selectedCommunity} onClose={() => setSelectedCommunity(null)} maxWidth="sm" fullWidth>
                    <DialogTitle>Topluluk Üyeleri</DialogTitle>
                    <DialogContent>
                      {membersLoading ? <CircularProgress /> : members.length === 0 ? <Typography color="text.secondary">Üye yok.</Typography> : (
                        <Stack spacing={2}>
                          {members.map(m => (
                            <Paper key={m.userId} sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <Box>
                                <Typography fontWeight={600}>{m.displayName || m.email}</Typography>
                                <Typography variant="body2" color="text.secondary">{m.email}</Typography>
                                <Chip label={getRoleLabel(m.role)} color={getRoleColor(m.role)} size="small" sx={{ mt: 1 }} />
                              </Box>
                              <Stack direction="row" spacing={1}>
                                {m.role !== 'admin' && m.role !== 'owner' && (
                                  m.role !== 'moderator' ? (
                                    <Button variant="outlined" color="warning" size="small" onClick={() => handleSetMemberRole(c.id, m.userId, 'moderator')}>Moderatör Yap</Button>
                                  ) : (
                                    <Button variant="outlined" color="secondary" size="small" onClick={() => handleSetMemberRole(c.id, m.userId, 'member')}>Moderatörlükten Çıkar</Button>
                                  )
                                )}
                                <Button variant="outlined" color="error" size="small" onClick={() => handleRemoveMember(c.id, m.userId)}>Çıkar</Button>
                              </Stack>
                            </Paper>
                          ))}
                        </Stack>
                      )}
                    </DialogContent>
                    <DialogActions>
                      <Button onClick={() => setSelectedCommunity(null)}>Kapat</Button>
                    </DialogActions>
                  </Dialog>
                )}
                <Button variant="outlined" size="small" sx={{ mt: 1, mr: 1 }} onClick={() => handleShowMessages(c.id)}>
                  Sohbeti Görüntüle
                </Button>
                {(user.role === 'admin' || user.role === 'owner') && (
                  <>
                    <Button variant="outlined" color="primary" size="small" sx={{ mt: 1, mr: 1 }} onClick={() => handleEditCommunityOpen(c)}>
                      Düzenle
                    </Button>
                    <Button variant="outlined" color="error" size="small" sx={{ mt: 1 }} onClick={() => setDeleteCommunityDialog({ open: true, id: c.id, name: c.name })}>
                      Sil
                    </Button>
                  </>
                )}
              </Paper>
            ))}
            {/* Topluluk Düzenle Dialogu */}
            <Dialog open={!!editCommunity} onClose={() => setEditCommunity(null)}>
              <DialogTitle>Topluluğu Düzenle</DialogTitle>
              <DialogContent>
                <TextField label="Topluluk Adı" value={editCommunityName} onChange={e => setEditCommunityName(e.target.value)} fullWidth sx={{ mb: 2 }} />
                <TextField label="Açıklama" value={editCommunityDesc} onChange={e => setEditCommunityDesc(e.target.value)} fullWidth multiline minRows={2} />
                {editCommunityError && <Typography color="error" mt={1}>{editCommunityError}</Typography>}
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setEditCommunity(null)}>İptal</Button>
                <Button onClick={handleEditCommunitySave} variant="contained" color="primary" disabled={editCommunityLoading}>
                  {editCommunityLoading ? 'Kaydediliyor...' : 'Kaydet'}
                </Button>
              </DialogActions>
            </Dialog>
            {/* Topluluk Sil Onay Dialogu */}
            <Dialog open={deleteCommunityDialog.open} onClose={() => setDeleteCommunityDialog({ open: false, id: null, name: '' })}>
              <DialogTitle>Topluluğu Sil</DialogTitle>
              <DialogContent>
                <Typography>"{deleteCommunityDialog.name}" adlı topluluğu silmek istediğinize emin misiniz? Bu işlem geri alınamaz!</Typography>
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setDeleteCommunityDialog({ open: false, id: null, name: '' })}>İptal</Button>
                <Button onClick={handleDeleteCommunity} color="error" variant="contained" disabled={deleteCommunityLoading}>
                  {deleteCommunityLoading ? 'Siliniyor...' : 'Sil'}
                </Button>
              </DialogActions>
            </Dialog>
            <Snackbar open={!!deleteCommunityMsg} autoHideDuration={3000} onClose={() => setDeleteCommunityMsg('')} message={deleteCommunityMsg} />
          </Box>
        )}
        {tab === 2 && (
          <Box>
            <Typography variant="h6" mb={3}>Kullanıcı Aktiviteleri</Typography>
            {activityTabUser && (
              <Box mb={2}>
                <Typography fontWeight={600}>{activityTabUser.name || activityTabUser.email}</Typography>
                <Typography variant="body2" color="text.secondary">{activityTabUser.email}</Typography>
              </Box>
            )}
            {logsLoading ? (
              <CircularProgress />
            ) : logsError ? (
              <Alert severity="error">{logsError}</Alert>
            ) : userLogs.length === 0 ? (
              <Typography color="text.secondary">Aktivite kaydı yok.</Typography>
            ) : (
              <Stack spacing={2}>
                {userLogs.map(log => (
                  <Paper key={log.id} sx={{ p: 2, borderRadius: 2 }}>
                    <Typography fontWeight={600}>{log.action}</Typography>
                    <Typography variant="body2" color="text.secondary">{new Date(log.timestamp).toLocaleString()}</Typography>
                    {log.meta && Object.keys(log.meta).length > 0 && (
                      <Typography variant="body2" color="text.secondary">Ek Bilgi: {JSON.stringify(log.meta)}</Typography>
                    )}
                  </Paper>
                ))}
              </Stack>
            )}
          </Box>
        )}
        {tab === 3 && (
          <Box>
            <Tabs value={modMsgTab} onChange={(_, v) => setModMsgTab(v)} sx={{ mb: 2 }}>
              <Tab label="Dosyalar" />
              <Tab label="Mesajlar" />
            </Tabs>
            {modMsgTab === 0 && (
              <React.Fragment>
                <Button variant="outlined" size="small" sx={{ mb: 2 }} onClick={() => fetchFiles(false)}>Yalnızca Aktif Dosyalar</Button>
                <Button variant="outlined" size="small" sx={{ mb: 2, ml: 1 }} onClick={() => fetchFiles(true)}>Tüm Dosyalar (Silinenler Dahil)</Button>
                {filesLoading ? <CircularProgress /> : files.length === 0 ? <Typography color="text.secondary">Dosya yok.</Typography> : (
                  <Stack spacing={2}>
                    {files.map(f => (
                      <Paper key={f.id} sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: f.deleted ? 0.5 : 1 }}>
                        <Box>
                          <Typography fontWeight={600}>{f.name}</Typography>
                          <Typography variant="body2" color="text.secondary">Yükleyen: {f.uploaderEmail}</Typography>
                          <Typography variant="body2" color="text.secondary">Yüklenme: {new Date(f.createdAt).toLocaleString()}</Typography>
                          <a href={f.url} target="_blank" rel="noopener noreferrer">Dosyayı Görüntüle</a>
                          {f.deleted && <Chip label="Silinmiş" color="error" size="small" sx={{ ml: 1 }} />}
                        </Box>
                        <Stack direction="row" spacing={1}>
                          {!f.deleted ? (
                            <IconButton color="error" onClick={() => handleDeleteFile(f.id)}><DeleteIcon /></IconButton>
                          ) : (
                            <IconButton color="success" onClick={() => handleRestoreFile(f.id)}><RestoreIcon /></IconButton>
                          )}
                        </Stack>
                      </Paper>
                    ))}
                  </Stack>
                )}
                <Snackbar open={!!fileActionMsg} autoHideDuration={3000} onClose={() => setFileActionMsg('')} message={fileActionMsg} />
                <Snackbar open={!!fileActionError} autoHideDuration={4000} onClose={() => setFileActionError('')} message={fileActionError} color="error" />
              </React.Fragment>
            )}
            {modMsgTab === 1 && (
              <React.Fragment>
                <Button variant="outlined" size="small" sx={{ mb: 2 }} onClick={() => fetchAllMessages(false)}>Yalnızca Aktif Mesajlar</Button>
                <Button variant="outlined" size="small" sx={{ mb: 2, ml: 1 }} onClick={() => fetchAllMessages(true)}>Tüm Mesajlar (Silinenler Dahil)</Button>
                {allMessagesLoading ? <CircularProgress /> : allMessages.length === 0 ? <Typography color="text.secondary">Mesaj yok.</Typography> : (
                  <Stack spacing={2}>
                    {allMessages.map(m => (
                      <Paper key={m.id} sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: m.deleted ? 0.5 : 1 }}>
                        <Box>
                          <Typography fontWeight={600}>{m.sender || m.senderId}</Typography>
                          <Typography variant="body2" color="text.secondary">Oda: {m.roomId}</Typography>
                          <Typography variant="body2" color="text.secondary">Tarih: {new Date(m.createdAt).toLocaleString()}</Typography>
                          <Typography>{m.text}</Typography>
                          {m.deleted && <Chip label="Silinmiş" color="error" size="small" sx={{ ml: 1 }} />}
                        </Box>
                        <Stack direction="row" spacing={1}>
                          {!m.deleted ? (
                            <IconButton color="error" onClick={() => handleDeleteMessageMod(m.roomId, m.id)}><DeleteIcon /></IconButton>
                          ) : (
                            <IconButton color="success" onClick={() => handleRestoreMessageMod(m.roomId, m.id)}><RestoreIcon /></IconButton>
                          )}
                        </Stack>
                      </Paper>
                    ))}
                  </Stack>
                )}
                <Snackbar open={!!msgActionMsg} autoHideDuration={3000} onClose={() => setMsgActionMsg('')} message={msgActionMsg} />
                <Snackbar open={!!msgActionError} autoHideDuration={4000} onClose={() => setMsgActionError('')} message={msgActionError} color="error" />
              </React.Fragment>
            )}
          </Box>
        )}
        {tab === 4 && user.role === 'admin' && (
          <Box>
            <Typography variant="h6" mb={3}>Sistem Genel Duyuruları</Typography>
            {!editSysAnn && (
              <Box component="form" onSubmit={handleAddSysAnn} mb={2} display="flex" gap={1} flexDirection="column">
                <TextField
                  value={newSysAnnTitle}
                  onChange={e => setNewSysAnnTitle(e.target.value)}
                  label="Başlık"
                  fullWidth
                  size="small"
                  sx={{ mb: 1 }}
                />
                <TextField
                  value={newSysAnnContent}
                  onChange={e => setNewSysAnnContent(e.target.value)}
                  label="İçerik"
                  fullWidth
                  size="small"
                  multiline
                  minRows={2}
                />
                <Button type="submit" variant="contained">Ekle</Button>
              </Box>
            )}
            {editSysAnn && (
              <Box component="form" onSubmit={handleEditSysAnn} mb={2} display="flex" gap={1} flexDirection="column">
                <TextField
                  value={editSysAnn.title}
                  onChange={e => setEditSysAnn(a => ({ ...a, title: e.target.value }))}
                  label="Başlık"
                  fullWidth
                  size="small"
                  sx={{ mb: 1 }}
                />
                <TextField
                  value={editSysAnn.content}
                  onChange={e => setEditSysAnn(a => ({ ...a, content: e.target.value }))}
                  label="İçerik"
                  fullWidth
                  size="small"
                  multiline
                  minRows={2}
                />
                <Box display="flex" gap={1}>
                  <Button type="submit" variant="contained">Kaydet</Button>
                  <Button variant="outlined" color="error" onClick={() => setEditSysAnn(null)}>İptal</Button>
                </Box>
              </Box>
            )}
            {sysAnnLoading ? <CircularProgress /> : sysAnnError ? <Typography color="error">{sysAnnError}</Typography> : sysAnns.length === 0 ? (
              <Typography color="text.secondary">Henüz sistem duyurusu yok.</Typography>
            ) : (
              <List>
                {sysAnns.map(a => (
                  <ListItem key={a.id} alignItems="flex-start" secondaryAction={
                    !a.deleted && (
                      <>
                        <IconButton color="primary" onClick={() => setEditSysAnn({ ...a })}>Düzenle</IconButton>
                        <IconButton color="error" onClick={() => handleDeleteSysAnn(a.id)}><DeleteIcon /></IconButton>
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
            <Snackbar open={!!sysAnnSuccess} autoHideDuration={3000} onClose={() => setSysAnnSuccess('')} message={sysAnnSuccess} />
            <Snackbar open={!!sysAnnError} autoHideDuration={4000} onClose={() => setSysAnnError('')} message={sysAnnError} color="error" />
          </Box>
        )}
      </Paper>
    </Box>
  );
};

export default AdminPanel; 