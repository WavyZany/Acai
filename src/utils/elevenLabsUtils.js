// ElevenLabs Text-to-Speech utility
const ELEVENLABS_API_KEY = import.meta.env.VITE_ELEVENLABS_API_KEY;
const VOICE_ID = 'EXAVITQu4vr4xnSDxMaL'; // Sarah - friendly female voice

/**
 * Convert text to speech using ElevenLabs API
 * @param {string} text - The text to convert to speech
 * @returns {Promise<void>}
 */
export const speakText = async (text) => {
  if (!ELEVENLABS_API_KEY) {
    console.warn('ElevenLabs API key not found, falling back to browser TTS');
    fallbackSpeak(text);
    return;
  }

  try {
    console.log('ElevenLabs TTS: Converting text to speech:', text);
    
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`,
      {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_monolingual_v1',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.0,
            use_speaker_boost: true
          }
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`ElevenLabs API error: ${response.status}`);
    }

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioUrl);
    
    // Play the audio
    await audio.play();
    
    // Clean up the URL after playing
    audio.onended = () => {
      URL.revokeObjectURL(audioUrl);
    };

  } catch (error) {
    console.error('ElevenLabs TTS error:', error);
    // Fallback to browser TTS
    fallbackSpeak(text);
  }
};

/**
 * Fallback to browser's built-in speech synthesis
 * @param {string} text - The text to speak
 */
const fallbackSpeak = (text) => {
  if ('speechSynthesis' in window) {
    console.log('Browser TTS: Using fallback speech synthesis:', text);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    // Try to use a female voice if available
    const voices = speechSynthesis.getVoices();
    const femaleVoice = voices.find(voice => 
      voice.name.includes('Female') || 
      voice.name.includes('Samantha') ||
      voice.name.includes('Victoria')
    );
    
    if (femaleVoice) {
      utterance.voice = femaleVoice;
    }
    
    speechSynthesis.speak(utterance);
  } else {
    console.warn('Speech synthesis not supported');
  }
};

/**
 * Stop any currently playing speech
 */
export const stopSpeaking = () => {
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
  }
};

/**
 * Generate confirmation message based on command action
 * @param {object} command - The parsed command object
 * @param {string} furnitureName - The name of the furniture
 * @returns {string} - Confirmation message
 */
export const generateConfirmationMessage = (command, furnitureName) => {
  switch (command.action) {
    case 'scale':
      if (command.value > 1) {
        return `Making the ${furnitureName} ${Math.round((command.value - 1) * 100)}% bigger`;
      } else if (command.value < 1) {
        return `Making the ${furnitureName} ${Math.round((1 - command.value) * 100)}% smaller`;
      }
      return `Scaling the ${furnitureName} to ${command.value}`;
    
    case 'rotate':
      return `Rotating the ${furnitureName} ${Math.round(command.value)} degrees`;
    
    case 'move':
      return `Moving the ${furnitureName}`;
    
    case 'height':
      if (command.value > 0) {
        return `Raising the ${furnitureName}`;
      } else if (command.value < 0) {
        return `Lowering the ${furnitureName}`;
      }
      return `Adjusting the ${furnitureName} height`;
    
    case 'delete':
      return `Removing the ${furnitureName}`;
    
    case 'select':
      return `Selecting the ${furnitureName}`;
    
    default:
      return command.message || 'Command executed';
  }
};

