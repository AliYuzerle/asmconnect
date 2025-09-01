import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { Box, Typography, List, ListItem, ListItemAvatar, ListItemText, Avatar, TextField, Button, CircularProgress } from '@mui/material';

const DirectMessagePanel = ({ token, currentUser, selectedUser }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [messageInput, setMessageInput] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!selectedUser) return;
    setLoading(true);
    axios.get(`/api/messaging/${selectedUser.id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setMessages(res.data))
      .catch(() => setMessages([]))
      .finally(() => setLoading(false));
  }, [selectedUser, token]);

  // Mesaj gönderme
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    setSending(true);
    try {
      await axios.post(`/api/messaging/${selectedUser.id}`, { text: messageInput }, { headers: { Authorization: `Bearer ${token}` } });
      setMessageInput("");
      // Mesajları tekrar çek
      axios.get(`/api/messaging/${selectedUser.id}`, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => setMessages(res.data));
    } catch (err) {}
    setSending(false);
  };

  // Otomatik scroll
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  if (!selectedUser) {
    return (
      <Box sx={{ flex: 1, bgcolor: '#fafbfc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Typography color="text.disabled">Bir kullanıcı seçin.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', bgcolor: '#fafbfc' }}>
      <Box sx={{ p: 2, bgcolor: '#232526', borderBottom: '1px solid #393e5a' }}>
        <Typography
          variant="h6"
          fontWeight={900}
          className="orbitron-header"
          sx={{
            color: '#FFD600',
            fontFamily: 'Orbitron, sans-serif',
            letterSpacing: 1.5,
            textShadow: '0 2px 8px rgba(0,0,0,0.12)',
          }}
        >
          {selectedUser.name || selectedUser.email}
        </Typography>
        <Typography variant="body2" sx={{ color: '#bfc0c0', fontFamily: 'Montserrat, sans-serif' }}>{selectedUser.email}</Typography>
      </Box>
      <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
        ) : (
          <List>
            {messages.length === 0 ? (
              <Typography color="text.disabled">Henüz mesaj yok.</Typography>
            ) : (
              messages.map(msg => (
                <ListItem key={msg.id} alignItems="flex-start" sx={{ justifyContent: msg.from === currentUser.id ? 'flex-end' : 'flex-start' }}>
                  {msg.from !== currentUser.id && (
                    <ListItemAvatar>
                      <Avatar>{selectedUser.name ? selectedUser.name[0] : selectedUser.email[0]}</Avatar>
                    </ListItemAvatar>
                  )}
                  <ListItemText
                    primary={msg.text}
                    secondary={new Date(msg.createdAt).toLocaleString()}
                    sx={{ textAlign: msg.from === currentUser.id ? 'right' : 'left', maxWidth: 400, bgcolor: msg.from === currentUser.id ? '#e3f2fd' : '#fff', borderRadius: 2, p: 1, m: 0 }}
                  />
                  {msg.from === currentUser.id && (
                    <ListItemAvatar>
                      <Avatar>{currentUser.name ? currentUser.name[0] : currentUser.email[0]}</Avatar>
                    </ListItemAvatar>
                  )}
                </ListItem>
              ))
            )}
            <div ref={messagesEndRef} />
          </List>
        )}
      </Box>
      <Box component="form" onSubmit={handleSendMessage} sx={{ p: 2, borderTop: '1px solid #e0e0e0', bgcolor: 'white', display: 'flex', gap: 1 }}>
        <TextField
          size="small"
          placeholder="Mesaj yaz..."
          value={messageInput}
          onChange={e => setMessageInput(e.target.value)}
          fullWidth
          disabled={sending}
        />
        <Button type="submit" variant="contained" color="primary" disabled={sending || !messageInput.trim()}>
          Gönder
        </Button>
      </Box>
    </Box>
  );
};

export default DirectMessagePanel; 