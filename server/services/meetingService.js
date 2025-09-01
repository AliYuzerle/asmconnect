const admin = require('firebase-admin');
const db = admin.database();

async function createMeeting({ communityId, title, description, date, createdBy }) {
  const meetingRef = db.ref('meetings').push();
  const id = meetingRef.key;
  const meeting = { id, communityId, title, description, date, createdBy, createdAt: Date.now() };
  await meetingRef.set(meeting);
  // Kurucuyu otomatik katılımcı yap
  await db.ref(`meeting_participants/${id}/${createdBy}`).set({ joinedAt: Date.now() });
  return meeting;
}

async function getMeetingsByUser(userId) {
  const snapshot = await db.ref('meeting_participants').once('value');
  if (!snapshot.exists()) return [];
  const participations = snapshot.val();
  const userMeetings = [];
  for (const meetingId in participations) {
    if (participations[meetingId][userId]) {
      const meetSnap = await db.ref(`meetings/${meetingId}`).once('value');
      if (meetSnap.exists()) userMeetings.push(meetSnap.val());
    }
  }
  return userMeetings;
}

async function joinMeeting(meetingId, userId) {
  await db.ref(`meeting_participants/${meetingId}/${userId}`).set({ joinedAt: Date.now() });
}

module.exports = { createMeeting, getMeetingsByUser, joinMeeting }; 