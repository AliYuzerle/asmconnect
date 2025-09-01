import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { List, ListItem, ListItemAvatar, ListItemText, Avatar, Typography, CircularProgress, Box } from '@mui/material';

const UserListPanel = ({ token, currentUserId, onSelectUser, selectedUserId }) => {
  console.log('SOHBET PANEL TOKEN:', token);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    axios.get('/api/auth/users', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        // Kendi hesabını listeden çıkar
        setUsers(res.data.filter(u => u.id !== currentUserId));
      })
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, [token, currentUserId]);

  return (
    <Box sx={{ width: 320, bgcolor: '#232526', height: '100vh', borderRight: '1px solid #393e5a', p: 0 }}>
      <Typography
        variant="h6"
        fontWeight={900}
        className="orbitron-header"
        sx={{
          p: 2,
          borderBottom: '1px solid #393e5a',
          color: '#FFD600',
          fontFamily: 'Orbitron, sans-serif',
          letterSpacing: 1.5,
          textShadow: '0 2px 8px rgba(0,0,0,0.12)',
        }}
      >
        Kullanıcılar
      </Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <List>
          {users.length === 0 ? (
            <Typography color="text.disabled" sx={{ p: 2 }}>Sistemde başka kullanıcı yok.</Typography>
          ) : (
            users.map(user => (
              <ListItem
                key={user.id}
                button
                selected={selectedUserId === user.id}
                onClick={() => onSelectUser(user)}
                sx={{ borderRadius: 2, mb: 1, bgcolor: selectedUserId === user.id ? 'primary.lighter' : 'white', boxShadow: selectedUserId === user.id ? 2 : 0 }}
              >
                <ListItemAvatar>
                  <Avatar>{user.name ? user.name[0] : user.email[0]}</Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={<Typography fontWeight={700}>{user.name || user.email}</Typography>}
                  secondary={user.email}
                />
              </ListItem>
            ))
          )}
        </List>
      )}
    </Box>
  );
};

export default UserListPanel; 