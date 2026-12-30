import { useEffect, useRef, useContext, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChatContext } from '../context/contexts';
import MessageBubble from '../components/Chat/MessageBubble';
import InputArea from '../components/Chat/InputArea';
import SubjectPicker from '../components/common/SubjectPicker';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Orb from '../components/common/Orb';

const COLUMN = 'w-full max-w-[1760px] mx-auto px-4 sm:px-8';

function Conversation({ chat }) {
  const { sendingChatId } = useContext(ChatContext);
  const [subjects, setSubjects] = useState([]);
  const scrollRef = useRef(null);
  const followRef = useRef(true);
  const lastTopRef = useRef(0);

  const { messages } = chat;
  const isThinking = sendingChatId === chat._id && !messages.some(m => m.isStreaming);

  // Follow the answer as it grows, until the student scrolls up to read.
  // lastTopRef is where we left the view, so anything above it was the student.
  const gapBelow = (el) => el.scrollHeight - el.scrollTop - el.clientHeight;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollTop < lastTopRef.current - 2 && gapBelow(el) > 80) followRef.current = false;
    if (followRef.current) el.scrollTop = el.scrollHeight;
    lastTopRef.current = el.scrollTop;
  }, [messages, isThinking]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (el.scrollTop > lastTopRef.current && gapBelow(el) < 80) followRef.current = true;
    else if (el.scrollTop < lastTopRef.current && gapBelow(el) > 80) followRef.current = false;
    lastTopRef.current = el.scrollTop;
  };

  const handleWheel = (e) => {
    if (e.deltaY < 0) followRef.current = false;
  };

  return (
    <div className="h-full flex flex-col">
      <header className="border-b border-mint-200">
        <div className={`${COLUMN} flex items-center gap-3 py-4`}>
          <h1 className="flex-1 min-w-0 truncate font-normal text-lg">{chat.title}</h1>
          <span className="tag !text-sm !px-3 !py-1">{chat.subject}</span>
        </div>
      </header>

      <div ref={scrollRef} onScroll={handleScroll} onWheel={handleWheel} className="flex-1 min-h-0 overflow-y-auto">
        {messages.length === 0 ? (
          <div className={`${COLUMN} min-h-full flex flex-col justify-center py-8`}>
            <Orb className="w-16 h-16 sm:w-20 sm:h-20 mb-6" />
            <h2 className="text-3xl sm:text-4xl font-normal tracking-tight">What are you stuck on?</h2>
            <p className="mt-3 mb-8 text-ink-600 max-w-xl">
              Type it, attach a photo of the problem, or record your voice.
            </p>
            <div className="max-w-3xl">
              <SubjectPicker label="Subjects for this doubt" hint="Leave empty to detect it from your question"
                selected={subjects} onChange={setSubjects} />
            </div>
          </div>
        ) : (
          <div className={`${COLUMN} py-8 space-y-8`}>
            {messages.map((msg, i) => <MessageBubble key={msg._id || i} message={msg} />)}

            {isThinking && (
              <div role="status" className="flex items-center gap-4 animate-fade-in">
                <Orb className="w-9 h-9" active />
                <span className="text-ink-600">Working on it</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className={`${COLUMN} pb-3 pt-1`}>
        <InputArea chatSubject={chat.subject} subjects={subjects} onSubjectsChange={setSubjects}
          onSend={() => { followRef.current = true; }} />
        <p className="mt-2 text-xs text-ink-600 text-center">
          AI can make mistakes. Verify important information.
        </p>
      </div>
    </div>
  );
}

export default function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeChat, loadChat } = useContext(ChatContext);

  useEffect(() => {
    let cancelled = false;
    loadChat(id).then(chat => {
      if (!chat && !cancelled) navigate('/dashboard', { replace: true });
    });
    return () => { cancelled = true; };
  }, [id, loadChat, navigate]);

  if (activeChat?._id !== id) {
    return <div className="h-full flex items-center justify-center"><LoadingSpinner /></div>;
  }

  return <Conversation key={id} chat={activeChat} />;
}
