import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Card, CardContent, Typography, Divider, List, ListItem, ListItemText, CircularProgress, Button, TextField, IconButton } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { db } from '../../firebase/firebaseConfig';
import { ref as dbRef, push, onValue, remove } from 'firebase/database';
import FileUpload from '../FileSharing/FileUpload';
import Link from '@mui/material/Link';
import Autocomplete from '@mui/material/Autocomplete';

const MeetingDetail = ({ token }) => {
  const { id } = useParams();
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Gündem maddeleri
  const [agenda, setAgenda] = useState([]);
  const [newAgenda, setNewAgenda] = useState('');
  const [myRole, setMyRole] = useState('');
  useEffect(() => {
    if (!meeting?.id) return;
    const agendaRef = dbRef(db, `meeting_agenda/${meeting.id}`);
    const unsubscribe = onValue(agendaRef, (snapshot) => {
      const arr = [];
      snapshot.forEach(child => {
        arr.push({ id: child.key, ...child.val() });
      });
      setAgenda(arr);
    });
    return () => unsubscribe();
  }, [meeting?.id]);

  // (Varsa) kendi rolünü belirle (ör: meeting.ownerId === benim id)
  useEffect(() => {
    if (!meeting) return;
    // Örnek: ownerId veya moderatör kontrolü
    const myEmail = JSON.parse(atob(token.split('.')[1])).email;
    setMyRole(meeting.ownerEmail === myEmail ? 'owner' : '');
  }, [meeting, token]);

  const handleAddAgenda = async (e) => {
    e.preventDefault();
    if (!newAgenda.trim()) return;
    await push(dbRef(db, `meeting_agenda/${meeting.id}`), {
      text: newAgenda,
      createdAt: Date.now(),
    });
    setNewAgenda('');
  };

  const handleDeleteAgenda = async (id) => {
    if (!window.confirm('Gündem maddesini silmek istediğinize emin misiniz?')) return;
    await remove(dbRef(db, `meeting_agenda/${meeting.id}/${id}`));
  };

  // Dosya ekleri
  const [files, setFiles] = useState([]);
  useEffect(() => {
    if (!meeting?.id) return;
    const filesRef = dbRef(db, `meeting_files/${meeting.id}`);
    const unsubscribe = onValue(filesRef, (snapshot) => {
      const arr = [];
      snapshot.forEach(child => {
        arr.push({ id: child.key, ...child.val() });
      });
      setFiles(arr.reverse());
    });
    return () => unsubscribe();
  }, [meeting?.id]);

  const handleFileUpload = async (url, file) => {
    await push(dbRef(db, `meeting_files/${meeting.id}`), {
      name: file.name,
      url,
      uploadedAt: Date.now(),
    });
  };

  // Toplantı notları
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  useEffect(() => {
    if (!meeting?.id) return;
    const notesRef = dbRef(db, `meeting_notes/${meeting.id}`);
    const unsubscribe = onValue(notesRef, (snapshot) => {
      const arr = [];
      snapshot.forEach(child => {
        arr.push({ id: child.key, ...child.val() });
      });
      setNotes(arr.reverse());
    });
    return () => unsubscribe();
  }, [meeting?.id]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    await push(dbRef(db, `meeting_notes/${meeting.id}`), {
      text: newNote,
      createdAt: Date.now(),
    });
    setNewNote('');
  };

  // Katılımcılar
  const [participants, setParticipants] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  useEffect(() => {
    if (!meeting?.id) return;
    const partRef = dbRef(db, `meeting_participants/${meeting.id}`);
    const unsubscribe = onValue(partRef, (snapshot) => {
      const arr = [];
      snapshot.forEach(child => {
        arr.push({ id: child.key, ...child.val() });
      });
      setParticipants(arr);
    });
    return () => unsubscribe();
  }, [meeting?.id]);
  // Tüm kullanıcıları çek (katılımcı eklemek için)
  useEffect(() => {
    if (!token) return;
    axios.get('/api/users', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setAllUsers(res.data))
      .catch(() => setAllUsers([]));
  }, [token]);

  const handleAddParticipant = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    await push(dbRef(db, `meeting_participants/${meeting.id}`), {
      userId: selectedUser.id,
      displayName: selectedUser.displayName,
      email: selectedUser.email,
      addedAt: Date.now(),
    });
    setSelectedUser(null);
  };

  const handleRemoveParticipant = async (id) => {
    if (!window.confirm('Katılımcıyı çıkarmak istediğinize emin misiniz?')) return;
    await remove(dbRef(db, `meeting_participants/${meeting.id}/${id}`));
  };

  useEffect(() => {
    const fetchMeeting = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`/api/meetings/${id}`, { headers: { Authorization: `Bearer ${token}` } });
        setMeeting(res.data);
      } catch (err) {
        setError('Toplantı bilgisi yüklenemedi');
      }
      setLoading(false);
    };
    fetchMeeting();
  }, [id, token]);

  const navigate = useNavigate();
  // Güncelleme modları
  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDate, setEditDate] = useState('');
  useEffect(() => {
    if (meeting) {
      setEditTitle(meeting.title || '');
      setEditDesc(meeting.description || '');
      setEditDate(meeting.date ? new Date(meeting.date).toISOString().slice(0, 16) : '');
    }
  }, [meeting]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await axios.patch(`/api/meetings/${meeting.id}`, { title: editTitle, description: editDesc, date: editDate }, { headers: { Authorization: `Bearer ${token}` } });
      setMeeting(m => ({ ...m, title: editTitle, description: editDesc, date: editDate }));
      setEditMode(false);
    } catch (err) {
      alert('Güncelleme başarısız');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Toplantıyı silmek istediğinize emin misiniz? Bu işlem geri alınamaz!')) return;
    try {
      await axios.delete(`/api/meetings/${meeting.id}`, { headers: { Authorization: `Bearer ${token}` } });
      navigate('/meetings');
    } catch (err) {
      alert('Toplantı silinemedi');
    }
  };

  if (loading) return <Box display="flex" justifyContent="center" mt={4}><CircularProgress /></Box>;
  if (error) return <Box color="error.main" textAlign="center" mt={4}>{error}</Box>;
  if (!meeting) return <Box textAlign="center" mt={4}>Toplantı bulunamadı.</Box>;

  return (
    <Box maxWidth={600} mx="auto" mt={4}>
      <Card>
        <CardContent>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Typography variant="h5" fontWeight={700} gutterBottom>{meeting.title}</Typography>
            {myRole === 'owner' && (
              <Box>
                <Button variant="outlined" size="small" sx={{ mr: 1 }} onClick={() => setEditMode(e => !e)}>{editMode ? 'İptal' : 'Düzenle'}</Button>
                <Button variant="contained" color="error" size="small" onClick={handleDelete}>Sil</Button>
              </Box>
            )}
          </Box>
          {editMode && myRole === 'owner' && (
            <Box component="form" onSubmit={handleUpdate} sx={{ mb: 2, mt: 1 }}>
              <TextField label="Başlık" value={editTitle} onChange={e => setEditTitle(e.target.value)} fullWidth margin="normal" required />
              <TextField label="Açıklama" value={editDesc} onChange={e => setEditDesc(e.target.value)} fullWidth margin="normal" multiline minRows={2} />
              <TextField label="Tarih" type="datetime-local" value={editDate} onChange={e => setEditDate(e.target.value)} fullWidth margin="normal" required />
              <Button type="submit" variant="contained" color="primary" sx={{ mt: 1 }}>Kaydet</Button>
            </Box>
          )}
          <Typography color="text.secondary" mb={2}>{meeting.description}</Typography>
          <Typography color="primary" mb={2}>{new Date(meeting.date).toLocaleString()}</Typography>
          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle1" fontWeight={600} mb={1}>Gündem</Typography>
          {myRole === 'owner' && (
            <Box component="form" onSubmit={handleAddAgenda} mb={2} display="flex" gap={1}>
              <TextField
                value={newAgenda}
                onChange={e => setNewAgenda(e.target.value)}
                label="Yeni gündem maddesi"
                fullWidth
                size="small"
              />
              <Button type="submit" variant="contained">Ekle</Button>
            </Box>
          )}
          <List>
            {agenda.length === 0 ? (
              <ListItem><ListItemText primary="(Gündem maddesi yok)" /></ListItem>
            ) : agenda.map(a => (
              <ListItem key={a.id} alignItems="flex-start" secondaryAction={
                myRole === 'owner' && (
                  <IconButton color="error" onClick={() => handleDeleteAgenda(a.id)}><DeleteIcon /></IconButton>
                )
              }>
                <ListItemText primary={a.text} secondary={a.createdAt ? new Date(a.createdAt).toLocaleString() : ''} />
              </ListItem>
            ))}
          </List>
          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle1" fontWeight={600} mb={1}>Dosya Ekleri</Typography>
          {myRole === 'owner' && (
            <Box mb={2}>
              <FileUpload roomId={`meeting-files/${meeting.id}`} user={{ displayName: '', email: '', uid: '' }} onUpload={handleFileUpload} />
            </Box>
          )}
          {files.length === 0 ? (
            <Typography color="text.secondary">(Dosya ekleri yok)</Typography>
          ) : (
            <List>
              {files.map(f => (
                <ListItem key={f.id}>
                  <ListItemText
                    primary={<Link href={f.url} target="_blank" rel="noopener noreferrer">{f.name}</Link>}
                    secondary={f.uploadedAt ? new Date(f.uploadedAt).toLocaleString() : ''}
                  />
                </ListItem>
              ))}
            </List>
          )}
          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle1" fontWeight={600} mb={1}>Toplantı Notları</Typography>
          {myRole === 'owner' && (
            <Box component="form" onSubmit={handleAddNote} mb={2} display="flex" gap={1}>
              <TextField
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                label="Yeni not"
                fullWidth
                size="small"
              />
              <Button type="submit" variant="contained">Ekle</Button>
            </Box>
          )}
          {notes.length === 0 ? (
            <Typography color="text.secondary">(Notlar yok)</Typography>
          ) : (
            <List>
              {notes.map(n => (
                <ListItem key={n.id}>
                  <ListItemText
                    primary={n.text}
                    secondary={n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                  />
                </ListItem>
              ))}
            </List>
          )}
          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle1" fontWeight={600} mb={1}>Katılımcılar</Typography>
          {myRole === 'owner' && (
            <Box component="form" onSubmit={handleAddParticipant} mb={2} display="flex" gap={1}>
              <Autocomplete
                options={allUsers.filter(u => !participants.some(p => p.userId === u.id))}
                getOptionLabel={u => u.displayName || u.email}
                value={selectedUser}
                onChange={(_, v) => setSelectedUser(v)}
                renderInput={params => <TextField {...params} label="Kullanıcı ekle" size="small" />}
                sx={{ flex: 1 }}
              />
              <Button type="submit" variant="contained">Ekle</Button>
            </Box>
          )}
          {participants.length === 0 ? (
            <Typography color="text.secondary">(Katılımcı yok)</Typography>
          ) : (
            <List>
              {participants.map(p => (
                <ListItem key={p.id} alignItems="flex-start" secondaryAction={
                  myRole === 'owner' && (
                    <IconButton color="error" onClick={() => handleRemoveParticipant(p.id)}><DeleteIcon /></IconButton>
                  )
                }>
                  <ListItemText primary={p.displayName || p.email} secondary={p.email} />
                </ListItem>
              ))}
            </List>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default MeetingDetail; 