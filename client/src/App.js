import React, { useState, useEffect } from 'react';
import { Route, Routes, Navigate, useParams, useLocation, useNavigate } from 'react-router-dom';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import Profile from './components/Auth/Profile';
import CommunityList from './components/Community/CommunityList';
import CommunityProfile from './components/Community/CommunityProfile';
import MeetingScheduler from './components/Community/MeetingScheduler';
import Chat from './components/Messaging/Chat';
import VerifyEmail from './components/Auth/VerifyEmail';
import Sidebar from './components/Layout/Navbar';
import UserList from './components/Messaging/UserList';
import MeetingDetail from './components/Community/MeetingDetail';
import { Box, Paper, Typography, Toolbar } from '@mui/material';
import AdminPanel from './components/Auth/AdminPanel';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import { ThemeProvider } from '@mui/material/styles';
import theme from './theme';

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [sysAnns, setSysAnns] = useState([]);
  const [showSysAnn, setShowSysAnn] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  // Giriş sonrası user bilgisini localStorage'a kaydet
  const handleLogin = (userData, jwt) => {
    setUser(userData);
    setToken(jwt);
    localStorage.setItem('accessToken', jwt);
    localStorage.setItem('user', JSON.stringify(userData));
  };
  const handleLogout = () => {
    setUser(null);
    setToken('');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Uygulama ilk açıldığında user ve token bilgisini localStorage'dan yükle
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('accessToken');
    if (storedUser) setUser(JSON.parse(storedUser));
    if (storedToken) setToken(storedToken);
  }, []);

  useEffect(() => {
    fetch('/api/auth/system/announcements')
      .then(res => res.json())
      .then(data => setSysAnns(Array.isArray(data) ? data.filter(a => !a.deleted) : []));
  }, []);

  // Route'a göre başlık belirle
  const getPageTitle = () => {
    if (location.pathname.startsWith('/chat')) return 'Sohbet';
    if (location.pathname.startsWith('/communities')) return 'Topluluk';
    if (location.pathname.startsWith('/meetings')) return 'Toplantı';
    if (location.pathname.startsWith('/profile')) return 'Profil';
    if (location.pathname.startsWith('/users')) return 'Kullanıcılar';
    if (location.pathname.startsWith('/verify-email')) return 'E-posta Doğrulama';
    if (location.pathname.startsWith('/register')) return 'Kayıt Ol';
    if (location.pathname.startsWith('/login')) return 'Giriş Yap';
    if (location.pathname.startsWith('/admin')) return 'Yönetim Paneli';
    return '';
  };

  return (
    <ThemeProvider theme={theme}>
      {user && <Sidebar user={user} onLogout={handleLogout} />}
      {showSysAnn && sysAnns.length > 0 && (
        <Snackbar
          open={showSysAnn}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
          onClose={() => setShowSysAnn(false)}
          autoHideDuration={10000}
          sx={{ zIndex: 2000 }}
          message={
            <Box>
              {sysAnns.map(a => (
                <Alert key={a.id} severity="info" sx={{ mb: 1, fontWeight: 600, fontSize: 16 }} onClose={() => setShowSysAnn(false)}>
                  <strong>{a.title}:</strong> {a.content} <span style={{ fontSize: 12, color: '#888', marginLeft: 8 }}>{a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}</span>
                </Alert>
              ))}
            </Box>
          }
        />
      )}
      <Box sx={{ ml: user ? 10 : 0, p: 0, minHeight: '100vh', bgcolor: '#18191A', width: '100vw' }}>
        {/* Teams-style Top Bar */}
        <Toolbar sx={{ minHeight: 64, bgcolor: '#232526', boxShadow: 1, borderRadius: 0, mb: 2, pl: 3 }}>
          <Typography variant="h5" fontWeight={900} color="#FFD600" sx={{ letterSpacing: 1 }}>
            {getPageTitle()}
          </Typography>
        </Toolbar>
        {/* Main Content Area */}
        <Box sx={{ width: '100%', p: 2 }}>
          <Paper elevation={0} sx={{ borderRadius: 0, p: 0, minHeight: '100vh', bgcolor: 'transparent', boxShadow: 'none' }}>
            <Routes>
              <Route path="/" element={<Navigate to="/login" />} />
              <Route path="/login" element={<Login onLogin={handleLogin} />} />
              <Route path="/register" element={<Register onRegister={() => window.location.href = '/login'} />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin" element={<AdminPanel user={user} token={token} />} />
              <Route path="/communities" element={<CommunityList token={token} />} />
              <Route path="/communities/:id" element={<CommunityProfile token={token} />} />
              <Route path="/meetings" element={<MeetingScheduler token={token} />} />
              <Route path="/meetings/:id" element={<MeetingDetail token={token} />} />
              <Route path="/users" element={<UserList token={token} />} />
              <Route path="/chat/:userId" element={<ChatRouteWrapper user={user} token={token} />} />
              <Route path="/chat" element={<Chat chatId={user?.id || user?.uid || 'global'} user={user} token={token} />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
            </Routes>
          </Paper>
        </Box>
      </Box>
    </ThemeProvider>
  );
}

function ChatRouteWrapper({ user, token }) {
  const { userId } = useParams();
  return <Chat chatId={getPrivateChatId(user, userId)} user={user} token={token} />;
}

// Yardımcı fonksiyon: iki kullanıcıya özel chat odası id'si
function getPrivateChatId(user, otherUserId) {
  if (!user || !otherUserId) return '';
  const ids = [user.id || user.uid, otherUserId].sort();
  return `private_${ids[0]}_${ids[1]}`;
}

export default App;
