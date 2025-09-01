const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const meetingService = require('../services/meetingService');

// Toplantı oluştur
router.post('/', auth, async (req, res) => {
  const { community_id, title, description, date } = req.body;
  if (!community_id || !title || !date) return res.status(400).json({ error: 'Eksik alanlar' });
  try {
    const meeting = await meetingService.createMeeting({
      communityId: community_id,
      title,
      description,
      date,
      createdBy: req.user.id
    });
    res.status(201).json(meeting);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toplantıları listele (kullanıcının katıldığı)
router.get('/', auth, async (req, res) => {
  try {
    const meetings = await meetingService.getMeetingsByUser(req.user.id);
    res.json(meetings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toplantıya katıl
router.post('/:id/join', auth, async (req, res) => {
  const meetingId = req.params.id;
  try {
    await meetingService.joinMeeting(meetingId, req.user.id);
    res.json({ message: 'Toplantıya katıldınız' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router; 