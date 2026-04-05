# MedAssist - AI-Powered Medicine Reminder & Elderly Care App

## Overview

MedAssist is a comprehensive mobile application designed to help elderly patients manage their medication schedules through AI-powered voice interaction, smart reminders, and emergency monitoring.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     MEDASSIST SYSTEM                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐                 │
│  │ Flutter  │───▶│  Node.js │───▶│ MongoDB │                 │
│  │   App    │◀───│  Backend │◀───│Firebase │                 │
│  └──────────┘    └────┬─────┘    └──────────┘                 │
│                        │                                       │
│                        ▼                                       │
│                 ┌──────────────┐                              │
│                 │     AI      │                              │
│                 │   Engine    │                              │
│                 │  (Voice +   │                              │
│                 │  NLP)       │                              │
│                 └──────────────┘                              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Core Features

### 1. Medicine Management
- Add/edit/delete medicines
- Set dosage and timing
- Before/After food options
- Active/Inactive status

### 2. Smart Reminders
- Time-based notifications
- Snooze functionality (15min)
- Delay options (30min)
- Take/Skip/Miss actions

### 3. Voice Assistant
- Speech-to-text recognition
- Natural language processing
- Text-to-speech responses
- Hands-free interaction

### 4. Emergency SOS
- One-tap emergency alert
- Caregiver notification
- Location sharing
- Quick call/message

### 5. Dashboard & Analytics
- Daily adherence score
- Weekly progress chart
- Streak tracking
- Activity logs

### 6. Daily Check-In
- "I'm OK" button
- Streak system
- Inactivity alerts

## Technology Stack

| Component | Technology |
|-----------|------------|
| Mobile App | Flutter |
| Backend | Node.js + Express |
| Database | MongoDB (Firebase ready) |
| Voice | speech_to_text + flutter_tts |
| AI/NLP | OpenAI GPT (mock in demo) |
| Notifications | flutter_local_notifications |

## Data Models

### User
```javascript
{
  id: UUID,
  name: String,
  age: Number,
  language: String,
  caregiverName: String,
  caregiverPhone: String,
  streak: Number,
  lastCheck: Date
}
```

### Medicine
```javascript
{
  id: UUID,
  userId: UUID,
  name: String,
  dosage: String,
  timing: String (HH:MM),
  foodOption: "before" | "with" | "after",
  condition: String,
  isActive: Boolean
}
```

### Reminder
```javascript
{
  id: UUID,
  medicineId: UUID,
  userId: UUID,
  time: String,
  status: "pending" | "taken" | "missed" | "delayed",
  scheduledAt: Date
}
```

### AdherenceLog
```javascript
{
  id: UUID,
  userId: UUID,
  medicineId: UUID,
  medicineName: String,
  status: "taken" | "missed" | "delayed",
  timestamp: Date
}
```

### EmergencyEvent
```javascript
{
  id: UUID,
  userId: UUID,
  type: "sos" | "fall" | "inactivity",
  status: "active" | "acknowledged" | "resolved",
  latitude: Number,
  longitude: Number,
  createdAt: Date
}
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/profile/:id` - Get user profile

### Medicines
- `GET /api/medicines/:userId` - Get user medicines
- `POST /api/medicines` - Add medicine
- `PUT /api/medicines/:id` - Update medicine
- `DELETE /api/medicines/:id` - Delete medicine

### Reminders
- `GET /api/reminders/:userId/today` - Get today's reminders
- `POST /api/reminders/:id/take` - Mark as taken
- `POST /api/reminders/:id/delay` - Delay reminder

### AI
- `POST /api/ai/command` - Process voice command
- `POST /api/ai/speak` - Text-to-speech

### Emergency
- `POST /api/emergency/sos` - Trigger SOS
- `POST /api/emergency/checkin` - Daily check-in

### Analytics
- `GET /api/analytics/:userId/weekly` - Weekly data
- `GET /api/analytics/:userId/adherence` - Adherence score

## User Flow

### First Launch
```
App Open → Welcome Screen → Enter Name & Age → Dashboard
```

### Adding Medicine
```
Dashboard → Add Button → Enter Details → Save → Reminder Set
```

### Taking Medicine
```
Reminder Fires → Voice Assistant → "Take my medicine" → Marked as Taken
```

### Emergency
```
Tap SOS → Confirm → Alert Sent → Caregiver Notified
```

## Voice Commands

| Command | Action |
|---------|--------|
| "Take my medicine" | Mark as taken |
| "Remind me in 30 minutes" | Delay reminder |
| "Skip for now" | Skip this dose |
| "How many left?" | Count remaining |
| "Hello/Hi" | Greeting response |

## Project Structure

```
medassist/
├── frontend/
│   ├── lib/
│   │   ├── models/
│   │   │   ├── user.dart
│   │   │   ├── medicine.dart
│   │   │   └── emergency.dart
│   │   ├── providers/
│   │   │   ├── auth_provider.dart
│   │   │   └── medicine_provider.dart
│   │   ├── services/
│   │   │   ├── api_service.dart
│   │   │   └── voice_service.dart
│   │   ├── screens/
│   │   │   ├── splash_screen.dart
│   │   │   ├── onboarding_screen.dart
│   │   │   ├── home_screen.dart
│   │   │   ├── medicine_list_screen.dart
│   │   │   ├── add_medicine_screen.dart
│   │   │   ├── voice_assistant_screen.dart
│   │   │   ├── dashboard_screen.dart
│   │   │   ├── emergency_screen.dart
│   │   │   └── settings_screen.dart
│   │   └── main.dart
│   └── pubspec.yaml
├── backend/
│   ├── src/
│   │   └── index.js
│   └── package.json
├── database/
│   └── schemas/
└── docs/
    └── SPEC.md
```

## Demo Features

For hackathon/demo purposes:
- In-memory database (data persists in SharedPreferences)
- Mock AI responses (no OpenAI key required)
- Simulated notifications
- Demo login (any name/age works)

## Future Enhancements

- [ ] Real AI integration (OpenAI GPT)
- [ ] Firebase authentication
- [ ] Cloud database
- [ ] Push notifications
- [ ] WhatsApp integration
- [ ] Fall detection using accelerometer
- [ ] Multi-language support
- [ ] Caregiver app

## Running the Project

### Backend
```bash
cd backend
npm install
npm run dev
```

### Flutter App
```bash
cd frontend
flutter pub get
flutter run
```

## License

MIT License
