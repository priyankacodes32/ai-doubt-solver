import { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { AuthContext, ChatContext } from '../context/contexts';
import { chatAPI } from '../services/api';
import { plainText, timeAgo } from '../utils/format';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Orb from '../components/common/Orb';

function SubjectBreakdown({ breakdown }) {
  const rows = Object.entries(breakdown).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...rows.map(([, count]) => count));

  return (
    <section aria-labelledby="subjects-heading">
      <h2 id="subjects-heading" className="text-xl font-normal mb-4">Your subjects</h2>
      <ul className="space-y-4">
        {rows.map(([subject, count]) => (
          <li key={subject}>
            <div className="flex justify-between text-sm mb-1.5">
              <span>{subject}</span>
              <span className="tabular-nums text-ink-600">{count}</span>
            </div>
            <div className="h-2.5 rounded-full bg-mint-200">
              <div className="h-full rounded-full bg-mint-500" style={{ width: `${(count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useContext(AuthContext);
  const { chats, loadingChats, chatsError, loadChats, createChat, deleteChat } = useContext(ChatContext);
  const [stats, setStats] = useState(null);
  const [creatingChat, setCreatingChat] = useState(false);
  const navigate = useNavigate();

  // Refresh the numbers when a chat is added or deleted
  useEffect(() => {
    chatAPI.getStats().then(({ data }) => setStats(data.stats)).catch(() => {});
  }, [chats.length]);

  const handleNewChat = async () => {
    setCreatingChat(true);
    const chat = await createChat();
    setCreatingChat(false);
    if (chat) navigate(`/chat/${chat._id}`);
  };

  const handleDelete = async (chatId) => {
    if (window.confirm('Delete this conversation?')) {
      await deleteChat(chatId);
    }
  };

  const hasBreakdown = stats && Object.keys(stats.subjectBreakdown).length > 0;

  return (
    <div className="h-full overflow-y-auto">
      <div className="px-4 sm:px-8 py-8">
        <section className="bg-mint-200 rounded-3xl p-6 sm:p-8 flex flex-wrap items-center gap-x-10 gap-y-6">
          <div className="flex-1 min-w-[16rem]">
            <h1 className="text-3xl sm:text-4xl font-normal tracking-tight">Hello, {user?.name?.split(' ')[0]}</h1>
            <p className="mt-2 text-ink-600">What would you like to learn today?</p>
          </div>

          {stats && (
            <dl className="grid grid-cols-3 gap-x-4 sm:gap-x-8">
              {[
                ['Conversations', stats.totalChats],
                ['Doubts solved', stats.totalDoubts],
                ['Subjects', Object.keys(stats.subjectBreakdown).length],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="text-xs sm:text-sm text-ink-600">{label}</dt>
                  <dd className="text-3xl font-normal tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          <button onClick={handleNewChat} disabled={creatingChat} className="btn-primary">
            {creatingChat ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            New doubt
          </button>
        </section>

        <div className={`mt-10 grid gap-10 ${hasBreakdown ? 'xl:grid-cols-[minmax(0,1fr)_20rem]' : ''}`}>
          <section aria-labelledby="recent-heading">
            <h2 id="recent-heading" className="text-xl font-normal mb-2">Recent conversations</h2>

            {loadingChats ? (
              <div className="flex justify-center py-16"><LoadingSpinner /></div>
            ) : chatsError ? (
              <div className="py-10">
                <p className="mb-4">Your conversations could not be loaded. Check your connection and try again.</p>
                <button onClick={loadChats} className="btn-secondary">Try again</button>
              </div>
            ) : chats.length === 0 ? (
              <div className="py-12 flex flex-col items-start gap-4">
                <Orb className="w-14 h-14" />
                <div>
                  <h3 className="text-lg font-normal">No conversations yet</h3>
                  <p className="text-ink-600">Ask your first doubt and it will be saved here.</p>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-mint-200">
                {chats.map(chat => (
                  <li key={chat._id} className="flex items-center gap-2 -mx-3 px-3 rounded-2xl hover:bg-mint-100 transition-colors">
                    <Link to={`/chat/${chat._id}`} className="flex-1 min-w-0 py-4 rounded-xl">
                      <span className="flex items-center gap-3">
                        <span className="font-normal truncate">{chat.title}</span>
                        <span className="tag">{chat.subject}</span>
                      </span>
                      <span className="flex items-baseline gap-4 mt-1 text-sm text-ink-600">
                        <span className="flex-1 truncate">{plainText(chat.lastMessage) || 'No questions asked yet'}</span>
                        <span className="flex-shrink-0">{timeAgo(chat.lastActivity)}</span>
                      </span>
                    </Link>
                    <button onClick={() => handleDelete(chat._id)} aria-label={`Delete ${chat.title}`} title="Delete" className="btn-icon">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {hasBreakdown && <SubjectBreakdown breakdown={stats.subjectBreakdown} />}
        </div>
      </div>
    </div>
  );
}
