import { useState, useContext, useRef, useEffect } from 'react';
import { Mic, MicOff, Send, Volume2, User, Loader, AlertTriangle, X, Clock, Bell, Trash2, Plus } from 'lucide-react';
import { UserContext } from '../App';
import { getGeminiResponse, speakText, stopSpeaking } from '../services/geminiService';
import './VoiceAssistant.css';

const API_URL = 'http://localhost:5500/api';

const FALLBACK_RESPONSES = {
  greeting: [
    "Namaste! Kaise hain aap? Main MedAssist hoon, aapki sehat ke liye yahan hoon.",
    "Hello! Aap kaise hain? Aap mujhe kuch bhi puch sakte hain.",
    "Hi! Kya aap theek hain? Main aapki madad ke liye ready hoon."
  ],
  medicineTaken: [
    "Bahut badhiya! Aapne sahi samay par dawai le li. Proud of you!",
    "Accha kiya! Aap health conscious hain. Continue karein!",
    "Good! Dawai lena mat bhoolna next time bhi."
  ],
  later: [
    "Theek hai, main aapko 30 minute baad yaad dilaunga.",
    "Okay, baad mein yaad karunga. Turant matlab 30 minute baad.",
    "Haan, theek hai. Main alert karunga aapko."
  ],
  noFood: [
    "Theek hai, pehle khaana kha lijiye. Dawai baad mein lena.",
    "Khana zaroor kha lijiye pehle. Health important hai.",
    "Okay, pet bhar ke khaana kha lijiye phir dawai lena."
  ],
  fine: [
    "Accha hai! Safar rahiye aur sehat ka khayal rakhna.",
    "Glad to hear! Aap theek hain ye sunke khushi hui.",
    "Bahut badhiya! Apni sehat ka poori tarah se khayal rakhna."
  ],
  help: [
    "Mujhe chinta ho rahi hai. Kya aap theek hain? Boliye?",
    "Aapko madad chahiye? Main sun raha hoon.",
    "Kya problem hai? Bataiye, main madad karunga."
  ],
  confusion: [
    "Koi baat nahi. Aap mujhse baat kar sakte hain.",
    "Confused mat hoiye. Main clear kar deta hoon.",
    "Sab theek hoga. Aap puchh lijiye jo puchna hai."
  ],
  default: [
    "Main sun raha hoon. Aap kya kahna chahte hain?",
    "Theek hai. Bataiye, main madad kar raha hoon.",
    "Haan, main samajh gaya. Aap continue karein."
  ]
};

function getFallbackResponse(message) {
  const lower = message.toLowerCase();
  
  if (lower.includes('hello') || lower.includes('hi') || lower.includes('namaste') || lower.includes('kaise')) {
    return FALLBACK_RESPONSES.greeting[Math.floor(Math.random() * FALLBACK_RESPONSES.greeting.length)];
  }
  if (lower.includes('took') || lower.includes('le li') || lower.includes('khaya') || lower.includes('done')) {
    return FALLBACK_RESPONSES.medicineTaken[Math.floor(Math.random() * FALLBACK_RESPONSES.medicineTaken.length)];
  }
  if (lower.includes('later') || lower.includes('baad') || lower.includes('delay')) {
    return FALLBACK_RESPONSES.later[Math.floor(Math.random() * FALLBACK_RESPONSES.later.length)];
  }
  if (lower.includes('not eaten') || lower.includes('khaana') || lower.includes('food')) {
    return FALLBACK_RESPONSES.noFood[Math.floor(Math.random() * FALLBACK_RESPONSES.noFood.length)];
  }
  if (lower.includes('fine') || lower.includes('theek') || lower.includes('okay')) {
    return FALLBACK_RESPONSES.fine[Math.floor(Math.random() * FALLBACK_RESPONSES.fine.length)];
  }
  if (lower.includes('help') || lower.includes('bachao') || lower.includes('need')) {
    return FALLBACK_RESPONSES.help[Math.floor(Math.random() * FALLBACK_RESPONSES.help.length)];
  }
  if (lower.includes('confused') || lower.includes('kya') || lower.includes('what')) {
    return FALLBACK_RESPONSES.confusion[Math.floor(Math.random() * FALLBACK_RESPONSES.confusion.length)];
  }
  
  return FALLBACK_RESPONSES.default[Math.floor(Math.random() * FALLBACK_RESPONSES.default.length)];
}

// Extract time in minutes from user message
function extractTimeFromMessage(message) {
  const lower = message.toLowerCase();
  
  // Match patterns like "30 minutes", "1 minute", "5 min", "1 hour", "2 hours"
  const minuteMatch = lower.match(/(\d+)\s*(minute|min|minutes|mint|mints)/);
  if (minuteMatch) {
    return parseInt(minuteMatch[1]);
  }
  
  const hourMatch = lower.match(/(\d+)\s*(hour|hours|ghanta|ghante)/);
  if (hourMatch) {
    return parseInt(hourMatch[1]) * 60;
  }
  
  // Check for specific time words
  if (lower.includes('half') && (lower.includes('hour') || lower.includes('ghanta'))) {
    return 30;
  }
  if (lower.includes('quarter') && (lower.includes('hour') || lower.includes('ghanta'))) {
    return 15;
  }
  
  // Default for "later" or "baad mein" without specific time
  if (lower.includes('later') || lower.includes('baad') || lower.includes('delay')) {
    return 30; // Default 30 minutes
  }
  
  return null;
}

export default function VoiceAssistant() {
  const { user } = useContext(UserContext);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState([
    { 
      role: 'assistant', 
      text: '🎤 Namaste! Main MedAssist hoon.\n\nAap mujhe voice mein baat kar sakte hain ya type kar sakte hain. Main aapki sehat ke liye yahan hoon!',
      isVoice: false
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [timers, setTimers] = useState([]);
  const [showTimerModal, setShowTimerModal] = useState(false);
  const [newTimer, setNewTimer] = useState({ minutes: 30, label: '' });
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const timerIntervalsRef = useRef({});

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    
    // Load saved timers from localStorage
    const savedTimers = localStorage.getItem('medassist_timers');
    if (savedTimers) {
      const parsed = JSON.parse(savedTimers);
      // Filter out expired timers
      const validTimers = parsed.filter(t => t.endTime > Date.now());
      setTimers(validTimers);
      localStorage.setItem('medassist_timers', JSON.stringify(validTimers));
    }
    
    return () => {
      stopSpeaking();
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      // Clear all timer intervals
      Object.values(timerIntervalsRef.current).forEach(clearInterval);
    };
  }, []);

  // Update timers every second
  useEffect(() => {
    const interval = setInterval(() => {
      setTimers(prev => {
        const now = Date.now();
        const updated = prev.map(timer => ({
          ...timer,
          remaining: Math.max(0, Math.ceil((timer.endTime - now) / 1000))
        })).filter(t => t.remaining > 0);
        
        if (updated.length !== prev.length) {
          localStorage.setItem('medassist_timers', JSON.stringify(updated));
        }
        
        return updated;
      });
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);

  // Check for timer completions
  useEffect(() => {
    timers.forEach(timer => {
      if (timer.remaining === 0 && !timer.triggered) {
        triggerTimerReminder(timer);
        // Mark as triggered
        setTimers(prev => prev.map(t => 
          t.id === timer.id ? { ...t, triggered: true } : t
        ));
      }
    });
  }, [timers]);

  const triggerTimerReminder = (timer) => {
    const reminderText = `⏰ Aapki reminder! ${timer.label || 'Dawai lene ka samay ho gaya hai.'} Kripya apni dawai le lijiye.`;
    
    const reminderMsg = {
      role: 'assistant',
      text: reminderText,
      isVoice: true,
      isTimer: true
    };
    
    setMessages(prev => [...prev, reminderMsg]);
    
    // Speak the reminder
    speakText(`Aapki reminder! ${timer.label || 'Dawai lene ka samay ho gaya hai.'} Kripya apni dawai le lijiye.`, 'hi');
    
    // Play notification sound (if supported)
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleVo5UJ3b2qRjQgNOrN7domdOBkWa2NmjZFAGQ5TU2JphZFEGQpPR1pdeX1tkV1hZWF1hZFxiZVtcX2BjYmBjYmFkZWZpamtsbW5vcHJzc3R0dHV2d3l6ent8fX5/gIGBgoKDhISFhYaGiIiJiouMjY6OkJCRkZKTlJSVlZaWmJiamptrnJ2en6ChoaKjpKWlpqeoqKmqq6ytrq+wsbKztLW2t7i5uru8vb6/wMHCw8TFxsfIycrLzM3Oz9DR0tPU1dbX2Nna29zd3t/g4eLj5OXm5+jp6uvs7e7v8PHy8/T19vf4+fr7/P3+/v7+/v7+/v7+');
      audio.volume = 0.5;
      audio.play().catch(() => {});
    } catch (e) {}
  };

  const createTimer = (minutes, label = 'Medicine Reminder') => {
    const timer = {
      id: Date.now().toString(),
      minutes,
      label,
      endTime: Date.now() + minutes * 60 * 1000,
      remaining: minutes * 60,
      triggered: false,
      createdAt: new Date().toISOString()
    };
    
    setTimers(prev => {
      const updated = [...prev, timer];
      localStorage.setItem('medassist_timers', JSON.stringify(updated));
      return updated;
    });
    
    return timer;
  };

  const cancelTimer = (timerId) => {
    setTimers(prev => {
      const updated = prev.filter(t => t.id !== timerId);
      localStorage.setItem('medassist_timers', JSON.stringify(updated));
      return updated;
    });
  };

  const processMessage = async (text, isVoice = false) => {
    if (!text.trim()) return;
    
    const userMessage = { role: 'user', text, isVoice };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setError(null);

    // Check for time-related commands
    const extractedMinutes = extractTimeFromMessage(text);
    const lower = text.toLowerCase();
    const isDelayCommand = lower.includes('later') || lower.includes('baad') || lower.includes('delay') || lower.includes('minute') || lower.includes('min');

    try {
      const result = await getGeminiResponse(text);
      
      let responseText;
      if (result.success && result.response) {
        responseText = result.response;
      } else {
        responseText = getFallbackResponse(text);
      }
      
      // If delay/timer command detected, create timer
      if (extractedMinutes && isDelayCommand) {
        const timer = createTimer(extractedMinutes, 'Medicine Reminder');
        const timerText = `⏰ Timer set! Main aapko ${extractedMinutes} minute baad yaad dilaunga.`;
        responseText = `${responseText} ${timerText}`;
      }
      
      const assistantMessage = { 
        role: 'assistant', 
        text: responseText,
        isVoice,
        language: result.language || 'hi'
      };
      setMessages(prev => [...prev, assistantMessage]);
      
      if (isVoice) {
        speakText(responseText, result.language || 'hi');
      }
    } catch (err) {
      let fallback = getFallbackResponse(text);
      
      // If delay/timer command detected
      if (extractedMinutes && isDelayCommand) {
        const timer = createTimer(extractedMinutes, 'Medicine Reminder');
        const timerText = `⏰ Timer set! Main aapko ${extractedMinutes} minute baad yaad dilaunga.`;
        fallback = `${fallback} ${timerText}`;
      }
      
      const errorMsg = { 
        role: 'assistant', 
        text: fallback,
        isVoice
      };
      setMessages(prev => [...prev, errorMsg]);
      
      if (isVoice) {
        speakText(fallback, 'hi');
      }
    }
    setLoading(false);
  };

  const handleSend = () => {
    if (input.trim()) {
      processMessage(input, false);
    }
  };

  const toggleListening = async () => {
    if (listening) {
      stopListening();
      return;
    }

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setError('Voice recognition not supported. Please type your message.');
      return;
    }

    setListening(true);
    setError(null);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = false;
    recognitionRef.current.lang = 'hi-IN';

    recognitionRef.current.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      stopListening();
      if (transcript) {
        processMessage(transcript, true);
      }
    };

    recognitionRef.current.onerror = (event) => {
      stopListening();
      if (event.error === 'no-speech') {
        setError('Koi awaaz sunai nahi di. Kripya phir se try karein.');
      } else if (event.error === 'not-allowed') {
        setError('Microphone access denied. Please allow microphone permission.');
      } else {
        setError('Voice recognition error. Please type your message.');
      }
    };

    recognitionRef.current.onend = () => {
      setListening(false);
    };

    recognitionRef.current.start();
  };

  const stopListening = () => {
    setListening(false);
    stopSpeaking();
    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const addQuickTimer = (minutes, label) => {
    const timer = createTimer(minutes, label);
    const timerText = `⏰ Timer set! Main aapko ${minutes} minute baad yaad dilaunga.`;
    
    const assistantMessage = {
      role: 'assistant',
      text: timerText,
      isVoice: false
    };
    setMessages(prev => [...prev, assistantMessage]);
    speakText(timerText, 'hi');
  };

  const quickActions = [
    { label: '✅ Dawai le li', response: 'I took my medicine' },
    { label: '⏰ 30 min baad', response: 'Remind me after 30 minutes' },
    { label: '⏰ 1 min baad', response: 'Remind me after 1 minute' },
    { label: '🍽️ Khana nahi khaya', response: 'I have not eaten food yet' },
    { label: '😊 Main theek hun', response: 'I am fine, thank you' },
    { label: '🚨 Help!', response: 'Help, I need help immediately' }
  ];

  return (
    <div className="voice-page">
      <div className="page-header">
        <h1>🎤 Voice Assistant</h1>
        <p>Talk to MedAssist in Hindi or English</p>
      </div>

      {/* ========== ACTIVE TIMERS SECTION ========== */}
      {timers.length > 0 && (
        <div className="active-timers">
          <div className="timers-header">
            <Clock size={20} />
            <h3>Active Reminders ({timers.length})</h3>
          </div>
          <div className="timers-list">
            {timers.map(timer => (
              <div key={timer.id} className="timer-item">
                <div className="timer-info">
                  <span className="timer-label">{timer.label}</span>
                  <span className="timer-time">{formatTime(timer.remaining)}</span>
                </div>
                <button className="cancel-timer-btn" onClick={() => cancelTimer(timer.id)}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="voice-container">
        <div className="assistant-header">
          <div className="assistant-avatar">
            <Volume2 size={32} />
          </div>
          <div>
            <h3>MedAssist AI</h3>
            <span className={listening ? 'online pulse' : 'offline'}>
              {listening ? '⏳ Sun raha hoon...' : 'Ready to help ✓'}
            </span>
          </div>
        </div>

        {error && (
          <div className="error-banner">
            <AlertTriangle size={18} />
            <span>{error}</span>
            <button onClick={() => setError(null)}><X size={16} /></button>
          </div>
        )}

        <div className="messages">
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.role}`}>
              {msg.role === 'assistant' && (
                <div className="avatar">
                  <Volume2 size={16} />
                </div>
              )}
              <div className="bubble">
                <p style={{ whiteSpace: 'pre-line' }}>{msg.text}</p>
                {msg.isVoice && (
                  <span className="voice-badge">🎤 Voice</span>
                )}
                {msg.isTimer && (
                  <span className="timer-badge">⏰ Reminder</span>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="avatar user">
                  <User size={16} />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="message assistant">
              <div className="avatar">
                <Volume2 size={16} />
              </div>
              <div className="bubble typing">
                <Loader size={18} className="spin" />
                <span>Sochh raha hoon...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="quick-actions">
          <p className="quick-label">⚡ Quick Actions:</p>
          <div className="action-buttons">
            {quickActions.map((action, i) => (
              <button key={i} onClick={() => processMessage(action.response, false)}>
                {action.label}
              </button>
            ))}
          </div>
        </div>

        <div className="timer-quick-actions">
          <p className="quick-label">⏰ Set Reminder:</p>
          <div className="action-buttons">
            <button onClick={() => addQuickTimer(1, 'Quick Reminder')}>1 min</button>
            <button onClick={() => addQuickTimer(5, 'Short Reminder')}>5 min</button>
            <button onClick={() => addQuickTimer(15, 'Medicine Reminder')}>15 min</button>
            <button onClick={() => addQuickTimer(30, 'Medicine Reminder')}>30 min</button>
            <button onClick={() => addQuickTimer(60, 'Hourly Reminder')}>1 hour</button>
          </div>
        </div>

        <div className="input-area">
          <button 
            className={`mic-btn ${listening ? 'listening' : ''}`}
            onClick={toggleListening}
            title={listening ? 'Stop Listening' : 'Start Voice Input'}
          >
            {listening ? <MicOff size={24} /> : <Mic size={24} />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message or speak..."
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          />
          <button className="send-btn" onClick={handleSend} disabled={!input.trim()}>
            <Send size={20} />
          </button>
        </div>
      </div>

      <div className="voice-tips">
        <h4>💡 Voice Tips:</h4>
        <ul>
          <li>🎤 "30 minute baad yaad dilao" - Set timer with voice</li>
          <li>⏰ "1 minute later" - Quick reminder</li>
          <li>🚨 Say "Help" for emergency</li>
          <li>😊 "Main theek hun" to confirm you're okay</li>
        </ul>
      </div>
    </div>
  );
}
