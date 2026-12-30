import { useContext, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Loader2, LogOut, Plus } from 'lucide-react';
import { AuthContext, ChatContext } from '../../context/contexts';
import Brand from '../common/Brand';
import ThemeToggle from '../common/ThemeToggle';

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 min-h-[44px] px-3 rounded-xl text-sm transition-colors ${
    isActive ? 'bg-mint-50 text-ink-900 font-normal' : 'text-ink-800 hover:bg-mint-100'
  }`;

// The app's one navigation column: brand, dashboard, recent chats and profile
export default function NavBar({ onNavigate }) {
  const { user, logout } = useContext(AuthContext);
  const { chats, createChat } = useContext(ChatContext);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  const handleNewChat = async () => {
    setCreating(true);
    const chat = await createChat();
    setCreating(false);
    if (chat) {
      navigate(`/chat/${chat._id}`);
      onNavigate();
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav aria-label="Main" className="h-full flex flex-col p-3">
      <Brand to="/dashboard" className="p-1 mb-5" />

      <button onClick={handleNewChat} disabled={creating} className="btn-primary w-full mb-4">
        {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
        New doubt
      </button>

      <NavLink to="/dashboard" onClick={onNavigate} className={linkClass}>
        <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
        Dashboard
      </NavLink>

      <div className="flex-1 min-h-0 mt-5 flex flex-col">
        {chats.length > 0 && (
          <>
            <h2 className="px-3 mb-1 text-sm font-normal text-ink-600">Recent</h2>
            <ul className="flex-1 min-h-0 overflow-y-auto space-y-0.5">
              {chats.map(chat => (
                <li key={chat._id}>
                  <NavLink to={`/chat/${chat._id}`} onClick={onNavigate} className={linkClass}>
                    <span className="truncate">{chat.title}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <ThemeToggle showLabel className={`${linkClass({ isActive: false })} mt-3`} />

      <div className="flex items-center gap-3 pt-3 mt-3 border-t border-mint-300">
        <span className="w-10 h-10 rounded-full bg-ink-900 text-mint-200 flex items-center justify-center font-medium flex-shrink-0"
          aria-hidden="true">
          {user?.name?.[0]?.toUpperCase()}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-normal truncate">{user?.name}</p>
          <p className="text-xs text-ink-600 truncate">{user?.email}</p>
        </div>
        <button onClick={handleLogout} aria-label="Sign out" title="Sign out" className="btn-icon hover:bg-mint-50">
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </nav>
  );
}
