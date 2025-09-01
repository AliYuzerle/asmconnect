import React, { useState } from 'react';
import UserListPanel from './UserListPanel';
import DirectMessagePanel from './DirectMessagePanel';

const Chat = ({ token, user }) => {
  const [selectedUser, setSelectedUser] = useState(null);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <UserListPanel
        token={token}
        currentUserId={user?.id}
        onSelectUser={setSelectedUser}
        selectedUserId={selectedUser?.id}
      />
      <DirectMessagePanel
        token={token}
        currentUser={user}
        selectedUser={selectedUser}
      />
    </div>
  );
};

export default Chat; 