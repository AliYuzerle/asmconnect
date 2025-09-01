import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { List, ListItem, ListItemAvatar, Avatar, ListItemText, CircularProgress, Box, Typography, TextField } from '@mui/material';
import { db } from '../../firebase/firebaseConfig';
import { ref as dbRef, onValue, query, limitToLast } from 'firebase/database';
import Badge from '@mui/material/Badge';

const UserList = ({ token }) => {
  console.log('SOHBET TOKEN:', token);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const myEmail = JSON.parse(atob(token.split('.')[1])).email;
  const myId = JSON.parse(atob(token.split('.')[1])).id || JSON.parse(atob(token.split('.')[1])).uid || myEmail;
  const [unreadCounts, setUnreadCounts] = useState({});

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const res = await axios.get('/api/auth/users', { headers: { Authorization: `Bearer ${token}` } });
        setUsers(res.data.filter(u => u.email !== myEmail));
      } catch (err) {
        setUsers([]);
      }
      setLoading(false);
    };
    fetchUsers();
  }, [token, myEmail]);

  useEffect(() => {
    // Okunmamış mesajları dinle
    const listeners = [];
    filteredUsers.forEach(user => {
      const chatId = getPrivateChatId({ id: myId }, user.id);
      const messagesRef = query(dbRef(db, `chats/${chatId}/messages`), limitToLast(1));
      const unsubscribe = onValue(messagesRef, (snapshot) => {
        let unread = 0;
        snapshot.forEach(child => {
          const msg = child.val();
          if (msg.senderId === user.id && !msg.readBy?.[myId]) unread++;
        });
        setUnreadCounts(prev => ({ ...prev, [user.id]: unread }));
      });
      listeners.push(unsubscribe);
    });
    return () => listeners.forEach(unsub => unsub());
  }, [filteredUsers, myId]);

  function getPrivateChatId(user, otherUserId) {
    if (!user || !otherUserId) return '';
    const ids = [user.id || user.uid, otherUserId].sort();
    return `private_${ids[0]}_${ids[1]}`;
  }

  const filteredUsers = users.filter(u =>
    (u.displayName || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <Box display="flex" justifyContent="center" mt={4}><CircularProgress /></Box>;

  return (
    <Box maxWidth={500} mx="auto" mt={4}>
      <Typography variant="h6" fontWeight={700} gutterBottom>Kullanıcılar</Typography>
      <TextField
        value={search}
        onChange={e => setSearch(e.target.value)}
        label="Kullanıcı ara"
        fullWidth
        size="small"
        sx={{ mb: 2 }}
      />
      <List>
        {filteredUsers.map(user => (
          <ListItem button key={user.id} onClick={() => navigate(`/chat/${user.id}`)}>
            <ListItemAvatar>
              <Badge color="error" variant="dot" invisible={!unreadCounts[user.id]}>
                <Avatar>{user.displayName?.[0]?.toUpperCase() || user.email[0].toUpperCase()}</Avatar>
              </Badge>
            </ListItemAvatar>
            <ListItemText primary={user.displayName || user.email} secondary={user.email} />
          </ListItem>
        ))}
        {filteredUsers.length === 0 && <Typography color="text.secondary" align="center" sx={{ mt: 2 }}>Kullanıcı bulunamadı.</Typography>}
      </List>
    </Box>
  );
};

export default UserList; 