import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Drawer, List, ListItem, ListItemButton, ListItemIcon, Tooltip, Avatar, Box, Menu, MenuItem } from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import GroupsIcon from '@mui/icons-material/Groups';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';

const navLinks = [
  { label: 'Sohbet', path: '/chat', icon: <ChatIcon /> },
  { label: 'Topluluk', path: '/communities', icon: <GroupsIcon /> },
  { label: 'Toplantı', path: '/meetings', icon: <CalendarMonthIcon /> },
  // Profil sekmesi kaldırıldı
];

const Sidebar = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = useState(null);
  const handleAvatarClick = (event) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);
  const handleProfile = () => {
    navigate('/profile');
    handleMenuClose();
  };
  const handleLogoutClick = () => {
    onLogout();
    handleMenuClose();
  };
  return (
    <Drawer
      variant="permanent"
      sx={{
        width: 80,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: { width: 80, boxSizing: 'border-box', background: 'linear-gradient(180deg, #232526 0%, #414345 100%)', color: '#fff', borderRight: 0 },
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <List sx={{ flexGrow: 1, pt: 2 }}>
          {navLinks.map(link => (
            <Tooltip title={link.label} placement="right" key={link.path} arrow>
              <ListItem disablePadding>
                <ListItemButton
                  selected={location.pathname.startsWith(link.path)}
                  onClick={() => navigate(link.path)}
                  sx={{ justifyContent: 'center', py: 2 }}
                >
                  <ListItemIcon sx={{ color: 'inherit', minWidth: 0 }}>{link.icon}</ListItemIcon>
                </ListItemButton>
              </ListItem>
            </Tooltip>
          ))}
          {/* Admin Paneli - Sadece admin ve moderator kullanıcılar görebilir */}
          {(user?.role === 'admin' || user?.role === 'moderator') && (
            <Tooltip title="Admin Paneli" placement="right" arrow>
              <ListItem disablePadding>
                <ListItemButton
                  selected={location.pathname.startsWith('/admin')}
                  onClick={() => navigate('/admin')}
                  sx={{ justifyContent: 'center', py: 2 }}
                >
                  <ListItemIcon sx={{ color: 'inherit', minWidth: 0 }}>
                    <AdminPanelSettingsIcon />
                  </ListItemIcon>
                </ListItemButton>
              </ListItem>
            </Tooltip>
          )}
        </List>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'center' }}>
          <Tooltip title={user?.displayName || user?.email || 'Profil'} placement="right" arrow>
            <Avatar
              onClick={handleAvatarClick}
              sx={{ cursor: 'pointer' }}
            >
              {user?.displayName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || '?'}
            </Avatar>
          </Tooltip>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          >
            <MenuItem onClick={handleProfile}>Profil</MenuItem>
            <MenuItem onClick={handleLogoutClick}>Çıkış Yap</MenuItem>
          </Menu>
        </Box>
      </Box>
    </Drawer>
  );
};

export default Sidebar; 