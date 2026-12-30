import { useState, useRef, useContext, useEffect } from 'react';
import { ArrowUp, BookOpen, ChevronDown, Image, Loader2, Mic, X } from 'lucide-react';
import { ChatContext } from '../../context/contexts';
import { SUBJECTS } from '../../constants/subjects';
import SubjectPicker from '../common/SubjectPicker';
import VoiceInput from './VoiceInput';
import toast from 'react-hot-toast';

const subjectLabel = (subjects, chatSubject) => {
  if (subjects.length === SUBJECTS.length) return 'All subjects';
  if (subjects.length > 1) return `${subjects.length} subjects`;
  if (subjects.length === 1) return subjects[0];
  return chatSubject && chatSubject !== 'General' ? chatSubject : 'Any subject';
};

export default function InputArea({ chatSubject, subjects, onSubjectsChange, onSend }) {
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [showVoice, setShowVoice] = useState(false);
  const [showSubjects, setShowSubjects] = useState(false);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  const { sendTextMessage, sendImageMessage, sendVoiceMessage, sendingMessage } = useContext(ChatContext);

  // Grow with the question, up to a limit
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [text, showVoice]);

  useEffect(() => {
    if (!showSubjects) return;
    const closeOnEscape = (e) => { if (e.key === 'Escape') setShowSubjects(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [showSubjects]);

  const attachImage = (file) => {
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image must be under 10MB');
      return;
    }
    attachImage(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSend = async () => {
    const question = text.trim();
    const file = imageFile;
    if (sendingMessage || (!question && !file)) return;

    setText('');
    removeImage();
    setShowSubjects(false);
    onSend();

    const sent = file
      ? await sendImageMessage(file, question, subjects)
      : await sendTextMessage(question, subjects);

    // Give the question back so it doesn't have to be typed again
    if (!sent) {
      setText(current => current || question);
      if (file) attachImage(file);
    }
  };

  const handleVoiceRecorded = async (audioBlob) => {
    setShowVoice(false);
    onSend();
    await sendVoiceMessage(audioBlob, subjects);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  if (showVoice) {
    return (
      <VoiceInput
        onRecorded={handleVoiceRecorded}
        onCancel={() => setShowVoice(false)}
        disabled={sendingMessage}
      />
    );
  }

  return (
    <div className="relative">
      {showSubjects && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setShowSubjects(false)} />
          <div className="absolute z-20 bottom-full left-0 mb-2 w-full max-w-xl bg-white border border-mint-300 rounded-2xl p-4 shadow-xl shadow-deep/20 animate-fade-in">
            <SubjectPicker label="Subjects for this doubt" hint="Leave empty to detect it from your question"
              selected={subjects} onChange={onSubjectsChange} />
          </div>
        </>
      )}

      <div className="bg-white border border-mint-300 rounded-3xl p-2 transition-shadow focus-within:border-mint-600 focus-within:ring-4 focus-within:ring-mint-200">
        {imagePreview && (
          <div className="relative inline-block m-2">
            <img src={imagePreview} alt="Preview" className="h-24 rounded-xl border border-mint-300 object-contain" />
            <button onClick={removeImage} aria-label="Remove image"
              className="absolute -top-3 -right-3 w-8 h-8 bg-ink-900 text-mint-100 rounded-full flex items-center justify-center hover:bg-mint-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Your doubt"
          placeholder={imageFile ? 'Add a question about the image (optional)' : 'Ask your doubt'}
          rows={1}
          className="block w-full resize-none bg-transparent px-3 pt-2.5 pb-2 text-base font-light leading-relaxed text-ink-900 placeholder-ink-600/80 focus:outline-none"
        />

        <div className="flex items-center gap-1">
          <button onClick={() => setShowSubjects(p => !p)} aria-expanded={showSubjects}
            className="inline-flex items-center gap-2 min-h-[44px] min-w-0 px-4 mr-auto rounded-full bg-mint-200 text-sm font-normal text-ink-900 hover:bg-mint-300 transition-colors">
            <BookOpen className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{subjectLabel(subjects, chatSubject)}</span>
            <ChevronDown className={`w-4 h-4 flex-shrink-0 transition-transform ${showSubjects ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>

          <button aria-label="Attach image" title="Attach image" onClick={() => fileInputRef.current?.click()}
            disabled={sendingMessage} className="btn-icon">
            <Image className="w-5 h-5" />
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />

          <button aria-label="Record voice" title="Record voice" onClick={() => setShowVoice(true)}
            disabled={sendingMessage} className="btn-icon">
            <Mic className="w-5 h-5" />
          </button>

          <button aria-label="Send" title="Send" onClick={handleSend}
            disabled={sendingMessage || (!text.trim() && !imageFile)}
            className="btn-primary w-11 h-11 !p-0 flex-shrink-0">
            {sendingMessage
              ? <Loader2 className="w-5 h-5 animate-spin" />
              : <ArrowUp className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
