import { useState, useEffect } from 'react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import './VoiceCommandButton.css';

export default function VoiceCommandButton({ onCommand, disabled }) {
  const [status, setStatus] = useState('idle'); // idle, listening, processing, success, error
  const [message, setMessage] = useState('');
  const [isWaitingForCommand, setIsWaitingForCommand] = useState(false);
  
  const { isListening, transcript, startListening, stopListening, isSupported } = useSpeechRecognition();

  // Auto-process when speech recognition ends with a transcript
  useEffect(() => {
    const processCommand = async () => {
      if (!isListening && isWaitingForCommand && transcript.trim()) {
        console.log('Voice Command Button: Auto-processing command:', transcript);
        setIsWaitingForCommand(false);
        setStatus('processing');
        setMessage('Processing...');
        
        try {
          await onCommand(transcript);
          setStatus('success');
          setMessage('Command executed!');
          setTimeout(() => {
            setStatus('idle');
            setMessage('');
          }, 2000);
        } catch (error) {
          console.error('Voice command error:', error);
          setStatus('error');
          setMessage(error.message || 'Command failed');
          setTimeout(() => {
            setStatus('idle');
            setMessage('');
          }, 3000);
        }
      }
    };

    processCommand();
  }, [isListening, isWaitingForCommand, transcript, onCommand]);

  const handleClick = async () => {
    if (!isSupported) {
      setStatus('error');
      setMessage('Voice commands not supported in this browser');
      setTimeout(() => setStatus('idle'), 3000);
      return;
    }

    if (status === 'listening' || isListening) {
      // Stop listening manually
      console.log('Voice Command Button: Manually stopping listening');
      stopListening();
      setIsWaitingForCommand(false);
      setStatus('idle');
      setMessage('');
    } else if (status === 'idle') {
      // Start listening
      console.log('Voice Command Button: Starting to listen');
      setStatus('listening');
      setMessage('Listening...');
      setIsWaitingForCommand(true);
      startListening();
    }
  };

  return (
    <div className="voice-command-container">
      <button
        className={`voice-command-button ${status}`}
        onClick={handleClick}
        disabled={disabled || status === 'processing'}
        title={isListening ? 'Click to stop and process' : 'Click to start voice command'}
      >
        <div className="mic-icon-wrapper">
          {status === 'listening' && (
            <>
              <div className="pulse-ring"></div>
              <div className="pulse-ring delay-1"></div>
              <div className="pulse-ring delay-2"></div>
            </>
          )}
          
          <svg className="mic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            {status === 'success' ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            ) : status === 'error' ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : status === 'processing' ? (
              <circle cx="12" cy="12" r="10" strokeWidth={2} className="spinner" />
            ) : (
              <>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </>
            )}
          </svg>
        </div>
        
        {isListening && transcript && (
          <div className="transcript-preview">
            "{transcript}"
          </div>
        )}
      </button>
      
      {message && (
        <div className={`voice-message ${status}`}>
          {message}
        </div>
      )}
      
      {!isSupported && (
        <div className="voice-message error">
          Voice commands require Chrome, Edge, or Safari
        </div>
      )}
    </div>
  );
}

