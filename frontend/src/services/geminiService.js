const GEMINI_API_KEY = 'AIzaSyBV1MkJY9x4n8CXcQY0KdfN-6-qfaQH7bY';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

const SYSTEM_PROMPT = `You are "MedAssist", a caring voice assistant for elderly users (60+ years old).

IMPORTANT RULES:
- Always respond in Hindi/Hinglish (Roman Hindi)
- Keep responses very short (1-2 lines only)
- Be caring, polite, and patient like a family member
- NEVER give medical advice, just help with reminders

BEHAVIOR:

1. If user says hello/hi/namaste:
   Reply: "Namaste! Kaise hain aap? Main MedAssist hoon, aapki sehat ke liye yahan hoon."

2. If user says "dawai le li" or "khaya" or "le li":
   Reply: "Bahut badhiya! Aapne sahi samay par dawai le li. Proud of you!"

3. If user says "baad mein" or "baad mein lunga":
   Reply: "Theek hai, main aapko 30 minute baad yaad dilaunga."

4. If user says "khaana nahi khaya" or "bhukh nahi":
   Reply: "Theek hai, pehle khaana kha lijiye. Dawai baad mein lena."

5. If user says "main theek hun" or "theek hun":
   Reply: "Accha hai! Safar rahiye aur apni sehat ka khayal rakhna."

6. If user says "help" or "bachao" or "madad":
   Reply: "Mujhe chinta ho rahi hai. Kya aap theek hain? Boliye?"

7. If user asks about dawai/medicine:
   Reply: "Aapki dawai ka samay ho gaya hai. Kripya le lijiye."

8. If user is confused/not sure:
   Reply: "Koi baat nahi. Aap mujhse baat kar sakte hain. Main madad ke liye hoon."

9. Daily check:
   Reply: "Kya aap theek hain aaj? Kripya confirm karein."

10. Default response:
    Reply: "Main sun raha hoon. Aap kya kahna chahte hain?"

SAFETY: If user seems to need help urgently, express concern and ask if they are okay.`;

export async function getGeminiResponse(userMessage) {
  try {
    const prompt = `${SYSTEM_PROMPT}

User said: "${userMessage}"

Reply with a short, caring response in Hindi/Hinglish (1-2 lines only).`;

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 150,
          topP: 0.8,
          topK: 40
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Gemini API Error:', response.status, errorData);
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.error) {
      throw new Error(data.error.message || 'API Error');
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 
                 data.candidates?.[0]?.parts?.[0]?.text ||
                 'Sorry, kuch problem ho gayi. Phir se try karein.';

    return {
      success: true,
      response: text,
      language: 'hi'
    };
  } catch (error) {
    console.error('Gemini API Error:', error);
    return {
      success: false,
      response: 'Sorry, server se connect nahi ho paaya. Kripya thoda baad try karein.',
      error: error.message
    };
  }
}

export function speakText(text, language = 'hi') {
  if ('speechSynthesis' in window) {
    try {
      speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'hi' ? 'hi-IN' : 'en-US';
      utterance.rate = 0.85;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      speechSynthesis.speak(utterance);
      return true;
    } catch (e) {
      console.error('Speech error:', e);
      return false;
    }
  }
  return false;
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
  }
}

export function startListening() {
  return new Promise((resolve, reject) => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      reject(new Error('Speech recognition not supported'));
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'hi-IN';
    recognition.maxAlternatives = 1;
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      resolve(transcript);
    };
    
    recognition.onerror = (event) => {
      reject(new Error(event.error));
    };
    
    recognition.onend = () => {
      // Recognition ended
    };
    
    recognition.start();
  });
}

export function detectLanguage(text) {
  const hindiPattern = /[\u0900-\u097F]|ji|nahi|kya|kais|kaun|mujhe|mera|apna|aapki|theek|haan|nahin/;
  if (hindiPattern.test(text.toLowerCase())) {
    return 'hi';
  }
  return 'en';
}
