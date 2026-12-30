import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2, X, Send } from 'lucide-react';
import Orb from '../common/Orb';
import toast from 'react-hot-toast';

export default function VoiceInput({ onRecorded, onCancel, disabled }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'recording' | 'stopped'
  const [duration, setDuration] = useState(0);
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const stopStream = () => {
    if (mediaRecorderRef.current?.stream) {
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopStream();
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        setStatus('stopped');
        stopStream();
      };

      mediaRecorder.start(250);
      setStatus('recording');
      setDuration(0);

      timerRef.current = setInterval(() => {
        setDuration(d => {
          if (d >= 120) { stopRecording(); return d; } // Max 2 minutes
          return d + 1;
        });
      }, 1000);
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        toast.error('Microphone access denied. Please allow microphone permissions.');
      } else {
        toast.error('Could not access microphone.');
      }
    }
  };

  const handleSend = () => {
    if (audioBlob) onRecorded(audioBlob);
  };

  const handleDiscard = () => {
    stopRecording();
    setAudioBlob(null);
    setAudioUrl(null);
    setStatus('idle');
    setDuration(0);
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="bg-white border border-mint-300 rounded-3xl p-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-normal text-base px-2">Record your doubt</h2>
        <button onClick={onCancel} aria-label="Close voice recorder" className="btn-icon">
          <X className="w-5 h-5" />
        </button>
      </div>

      {status === 'idle' && (
        <div className="text-center pb-4">
          <button onClick={startRecording} aria-label="Start recording"
            className="w-16 h-16 bg-ink-900 hover:bg-mint-700 text-mint-200 rounded-full inline-flex items-center justify-center transition-colors">
            <Mic className="w-7 h-7" />
          </button>
          <p className="text-sm text-ink-600 mt-3">Press to start and speak clearly. Up to 2 minutes.</p>
        </div>
      )}

      {status === 'recording' && (
        <div className="text-center pb-4">
          <button onClick={stopRecording} aria-label="Stop recording"
            className="relative w-16 h-16 rounded-full inline-flex items-center justify-center text-deep">
            <Orb className="!absolute inset-0 w-16 h-16" active />
            <Square className="relative w-5 h-5 fill-current" />
          </button>
          <p className="text-2xl font-normal tabular-nums mt-3" role="timer">{formatTime(duration)}</p>
          <p className="text-sm text-ink-600">Recording. Press to stop.</p>
        </div>
      )}

      {status === 'stopped' && (
        <div className="p-2">
          {audioUrl && <audio controls src={audioUrl} className="w-full mb-4" />}
          <div className="flex justify-end gap-2">
            <button onClick={handleDiscard} className="btn-secondary">
              <X className="w-4 h-4" /> Discard
            </button>
            <button onClick={handleSend} disabled={disabled} className="btn-primary">
              {disabled
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</>
                : <><Send className="w-4 h-4" /> Send recording</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
