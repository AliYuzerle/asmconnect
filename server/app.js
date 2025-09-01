require('dotenv').config();
console.log('FIREBASE_DATABASE_URL:', process.env.FIREBASE_DATABASE_URL);
const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Firebase Admin başlat
const admin = require('firebase-admin');
const serviceAccount = require('./firebaseServiceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: process.env.FIREBASE_DATABASE_URL
});

// Auth route
app.use('/api/auth', require('./routes/auth'));

// Sağlık kontrolü
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/messaging', require('./routes/messaging'));
app.use('/api/community', require('./routes/community'));
app.use('/api/meetings', require('./routes/meetings'));

module.exports = app; 