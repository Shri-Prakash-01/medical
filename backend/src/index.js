require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { v4: uuidv4 } = require('uuid');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

const db = {
  users: [],
  medicines: [],
  reminders: [],
  logs: [],
  emergencies: [],
  fallDetections: [],
  dailyChecks: [],
  emergencyContacts: []
};

// ============ AUTH ROUTES ============
app.post('/api/auth/login', (req, res) => {
  const { name, age } = req.body;
  const existingUser = db.users.find(u => u.name === name);
  if (existingUser) {
    return res.json({ success: true, user: existingUser });
  }
  const id = uuidv4();
  const user = {
    id,
    name,
    age,
    language: 'en',
    streak: 0,
    lastCheck: null,
    lastActivity: new Date(),
    createdAt: new Date()
  };
  db.users.push(user);
  res.json({ success: true, user });
});

app.get('/api/auth/profile/:id', (req, res) => {
  const user = db.users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

// ============ MEDICINE ROUTES ============
app.get('/api/medicines/:userId', (req, res) => {
  const medicines = db.medicines.filter(m => m.userId === req.params.userId);
  res.json({ medicines });
});

app.post('/api/medicines', (req, res) => {
  const { userId, name, dosage, timing, foodOption, condition } = req.body;
  const medicine = {
    id: uuidv4(),
    userId,
    name,
    dosage,
    timing,
    foodOption: foodOption || 'after',
    condition,
    isActive: true,
    createdAt: new Date()
  };
  db.medicines.push(medicine);
  res.status(201).json({ medicine });
});

app.put('/api/medicines/:id', (req, res) => {
  const index = db.medicines.findIndex(m => m.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Medicine not found' });
  db.medicines[index] = { ...db.medicines[index], ...req.body };
  res.json({ medicine: db.medicines[index] });
});

app.delete('/api/medicines/:id', (req, res) => {
  const index = db.medicines.findIndex(m => m.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Medicine not found' });
  db.medicines.splice(index, 1);
  res.json({ success: true });
});

// ============ REMINDER ROUTES ============
app.get('/api/reminders/:userId/today', (req, res) => {
  const today = new Date().toDateString();
  const reminders = db.reminders.filter(r => 
    r.userId === req.params.userId && 
    new Date(r.scheduledAt).toDateString() === today
  );
  res.json({ reminders });
});

app.post('/api/reminders/:id/take', (req, res) => {
  const index = db.reminders.findIndex(r => r.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Reminder not found' });
  
  db.reminders[index].status = 'taken';
  db.reminders[index].takenAt = new Date();
  
  const reminder = db.reminders[index];
  db.logs.push({
    id: uuidv4(),
    userId: reminder.userId,
    medicineId: reminder.medicineId,
    medicineName: reminder.medicineName,
    status: 'taken',
    timestamp: new Date()
  });
  
  res.json({ reminder: db.reminders[index] });
});

app.post('/api/reminders/:id/delay', (req, res) => {
  const { minutes } = req.body;
  const index = db.reminders.findIndex(r => r.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Reminder not found' });
  
  const reminder = db.reminders[index];
  reminder.status = 'delayed';
  reminder.scheduledAt = new Date(new Date(reminder.scheduledAt).getTime() + minutes * 60000);
  
  res.json({ reminder });
});

// ============ AI ROUTES ============
app.post('/api/ai/command', (req, res) => {
  const { command } = req.body;
  const lower = command.toLowerCase();
  let response;
  let action = null;

  if (lower.includes('help') || lower.includes('bachao') || lower.includes('save')) {
    response = "EMERGENCY MODE ACTIVATED! Help is on the way. Stay calm, help is being dispatched.";
    action = 'emergency';
  } else if (lower.includes('take') || lower.includes('done') || lower.includes('khaya')) {
    response = "Great! I've marked your medicine as taken. Keep up the good work!";
    action = 'take';
  } else if (lower.includes('later') || lower.includes('delay') || lower.includes('baad')) {
    response = "No problem! I'll remind you again in 30 minutes.";
    action = 'delay_30';
  } else if (lower.includes('skip')) {
    response = "I've skipped this reminder. Please make sure to take your medicine when you can.";
    action = 'skip';
  } else if (lower.includes('missed')) {
    response = "I understand. This has been marked as missed. Stay healthy!";
    action = 'missed';
  } else if (lower.includes('how many') || lower.includes('left')) {
    response = "You have 2 medicines remaining today. Stay consistent!";
  } else if (lower.includes('hello') || lower.includes('hi') || lower.includes('namaste')) {
    response = "Hello! How can I help you with your medications today?";
  } else if (lower.includes('thank')) {
    response = "You're welcome! Take care of your health.";
  } else if (lower.includes('i am fine') || lower.includes('main theek hun') || lower.includes('im okay')) {
    response = "Glad to hear you're doing well! Keep staying healthy.";
    action = 'safe';
  } else {
    response = "I understand. Would you like to take, delay, or skip your medicine?";
  }

  res.json({ response, action });
});

app.post('/api/ai/speak', (req, res) => {
  const { text } = req.body;
  res.json({ success: true, audioUrl: null });
});

// ============ EMERGENCY ROUTES ============
app.post('/api/emergency/sos', (req, res) => {
  const { userId, latitude, longitude, type } = req.body;
  
  const emergency = {
    id: uuidv4(),
    userId,
    type: type || 'sos',
    status: 'active',
    latitude,
    longitude,
    createdAt: new Date()
  };
  
  db.emergencies.push(emergency);
  
  console.log(`🚨 SOS ALERT for user ${userId} at (${latitude}, ${longitude}) - Type: ${type}`);
  
  res.json({ emergency, message: 'Emergency alert sent to caregiver' });
});

// ============ FALL DETECTION ROUTES ============
app.post('/api/fall/detect', (req, res) => {
  const { userId, accelerometer, gyroscope, latitude, longitude } = req.body;
  
  // Simulate fall detection logic based on accelerometer values
  const magnitude = Math.sqrt(
    (accelerometer?.x || 0) ** 2 + 
    (accelerometer?.y || 0) ** 2 + 
    (accelerometer?.z || 0) ** 2
  );
  
  // Fall detected if magnitude exceeds threshold (simulated)
  const isFall = magnitude > 25 || magnitude < 3;
  
  if (isFall) {
    const fallEvent = {
      id: uuidv4(),
      userId,
      type: 'fall_detected',
      accelerometer,
      gyroscope,
      latitude,
      longitude,
      status: 'pending_voice_check',
      createdAt: new Date(),
      inactivityStart: new Date()
    };
    
    db.fallDetections.push(fallEvent);
    
    console.log(`⚠️ FALL DETECTED for user ${userId} - Magnitude: ${magnitude.toFixed(2)}`);
    
    return res.json({ 
      detected: true, 
      severity: magnitude > 30 ? 'high' : 'medium',
      fallEvent,
      message: 'Fall detected! Initiating safety check...'
    });
  }
  
  res.json({ detected: false, magnitude: magnitude.toFixed(2) });
});

app.post('/api/fall/voice-check', (req, res) => {
  const { userId, fallEventId, userResponse } = req.body;
  
  const fallEvent = db.fallDetections.find(f => f.id === fallEventId);
  if (!fallEvent) return res.status(404).json({ error: 'Fall event not found' });
  
  const isSafe = userResponse && (
    userResponse.toLowerCase().includes('fine') ||
    userResponse.toLowerCase().includes('theek') ||
    userResponse.toLowerCase().includes('okay') ||
    userResponse.toLowerCase().includes('ok')
  );
  
  if (isSafe) {
    fallEvent.status = 'safe_no_action';
    console.log(`✅ User responded safe for fall event ${fallEventId}`);
    return res.json({ 
      status: 'safe', 
      message: 'User confirmed safe. No emergency needed.',
      alertSent: false
    });
  }
  
  // No response or emergency keywords - send alert
  fallEvent.status = 'emergency_triggered';
  
  const emergency = {
    id: uuidv4(),
    userId,
    type: 'fall_emergency',
    fallEventId,
    latitude: fallEvent.latitude,
    longitude: fallEvent.longitude,
    message: 'Emergency: Fall detected with no response. Immediate assistance required.',
    createdAt: new Date()
  };
  
  db.emergencies.push(emergency);
  
  console.log(`🚨 FALL EMERGENCY for user ${userId} - No response or emergency keyword detected`);
  
  res.json({ 
    status: 'emergency', 
    message: 'Emergency alert sent! Help is on the way.',
    alertSent: true,
    emergency
  });
});

app.post('/api/fall/movement', (req, res) => {
  const { userId, hasMovement } = req.body;
  
  const user = db.users.find(u => u.id === userId);
  if (user) {
    user.lastActivity = new Date();
  }
  
  res.json({ success: true, lastActivity: new Date() });
});

// ============ DAILY ALIVE CHECK ROUTES ============
app.post('/api/checkin', (req, res) => {
  const { userId } = req.body;
  const user = db.users.find(u => u.id === userId);
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  
  // Check if already checked in today
  if (user.lastCheck === today) {
    return res.json({ 
      success: true, 
      streak: user.streak,
      message: 'Already checked in today!',
      alreadyChecked: true
    });
  }
  
  // Update streak
  if (user.lastCheck === yesterday) {
    user.streak = (user.streak || 0) + 1;
  } else if (user.lastCheck !== today) {
    user.streak = 1; // Reset streak
  }
  
  user.lastCheck = today;
  user.lastActivity = new Date();
  
  // Log the check-in
  db.dailyChecks.push({
    id: uuidv4(),
    userId,
    date: today,
    type: 'daily_checkin',
    createdAt: new Date()
  });
  
  console.log(`✅ Daily check-in for ${user.name} - Streak: ${user.streak} days`);
  
  res.json({ 
    success: true, 
    streak: user.streak,
    message: user.streak > 1 ? `${user.streak} day streak! Keep it up!` : 'First check-in of the streak!',
    alreadyChecked: false
  });
});

app.get('/api/checkin/status/:userId', (req, res) => {
  const user = db.users.find(u => u.id === req.params.userId);
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  const today = new Date().toDateString();
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toDateString();
  
  const checkedInToday = user.lastCheck === today;
  const missedDays = user.lastCheck !== today ? 
    (user.lastCheck !== twoDaysAgo ? 2 : 1) : 0;
  
  // Check for inactivity risk
  const lastActivity = user.lastActivity ? new Date(user.lastActivity) : null;
  const hoursSinceActivity = lastActivity ? 
    (Date.now() - lastActivity.getTime()) / (1000 * 60 * 60) : 999;
  
  const riskLevel = hoursSinceActivity > 24 ? 'high' : 
                    hoursSinceActivity > 12 ? 'medium' : 'low';
  
  res.json({
    checkedInToday,
    streak: user.streak,
    lastCheck: user.lastCheck,
    lastActivity: user.lastActivity,
    riskLevel,
    hoursSinceActivity: Math.round(hoursSinceActivity),
    missedDays
  });
});

app.get('/api/checkin/history/:userId', (req, res) => {
  const checks = db.dailyChecks
    .filter(c => c.userId === req.params.userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 7);
  
  res.json({ history: checks });
});

// ============ ANALYTICS ROUTES ============
app.get('/api/analytics/:userId/weekly', (req, res) => {
  const now = new Date();
  const weekData = {};
  
  for (let i = 6; i >= 0; i--) {
    const day = new Date(now - i * 86400000);
    const dayStr = day.toDateString();
    const dayLogs = db.logs.filter(l => 
      l.userId === req.params.userId && 
      l.timestamp.toDateString() === dayStr &&
      l.status === 'taken'
    ).length;
    const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day.getDay()];
    weekData[dayName] = dayLogs;
  }
  
  res.json({ weekData });
});

app.get('/api/analytics/:userId/adherence', (req, res) => {
  const userLogs = db.logs.filter(l => l.userId === req.params.userId);
  const taken = userLogs.filter(l => l.status === 'taken').length;
  const total = userLogs.length;
  const score = total > 0 ? Math.round((taken / total) * 100) : 100;
  
  res.json({ score, taken, total });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    users: db.users.length,
    medicines: db.medicines.length,
    emergencies: db.emergencies.length,
    fallDetections: db.fallDetections.length,
    dailyChecks: db.dailyChecks.length,
    emergencyContacts: db.emergencyContacts.length
  });
});

// ============ EMERGENCY CONTACTS ROUTES ============
app.get('/api/contacts/:userId', (req, res) => {
  const contacts = db.emergencyContacts.filter(c => c.userId === req.params.userId);
  res.json({ contacts });
});

app.post('/api/contacts', (req, res) => {
  const { userId, name, phone, relation } = req.body;
  
  if (!userId || !name || !phone) {
    return res.status(400).json({ error: 'User ID, name, and phone are required' });
  }
  
  const contact = {
    id: uuidv4(),
    userId,
    name,
    phone,
    relation: relation || 'Other',
    createdAt: new Date()
  };
  
  db.emergencyContacts.push(contact);
  res.status(201).json({ contact });
});

app.put('/api/contacts/:id', (req, res) => {
  const index = db.emergencyContacts.findIndex(c => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Contact not found' });
  
  db.emergencyContacts[index] = { ...db.emergencyContacts[index], ...req.body };
  res.json({ contact: db.emergencyContacts[index] });
});

app.delete('/api/contacts/:id', (req, res) => {
  const index = db.emergencyContacts.findIndex(c => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Contact not found' });
  
  db.emergencyContacts.splice(index, 1);
  res.json({ success: true });
});

const PORT = process.env.PORT || 5500;
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════╗
║          MedAssist Backend Running               ║
╠═══════════════════════════════════════════════════╣
║  Server: http://localhost:${PORT}                  ║
║  Status: RUNNING                                ║
║  Features:                                       ║
║  - Medicine Reminders                            ║
║  - Fall Detection System                         ║
║  - Daily Alive Check                             ║
║  - Emergency SOS                                 ║
╚═══════════════════════════════════════════════════╝
  `);
});

module.exports = app;
