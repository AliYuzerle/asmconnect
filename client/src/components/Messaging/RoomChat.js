import React from 'react';
import Chat from './Chat';

const RoomChat = ({ roomId, user }) => {
  // roomId: toplantı odası veya topluluk id'si
  return <Chat chatId={roomId} user={user} />;
};

export default RoomChat; 