import { Suspense, useContext, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { ChatContext } from '../../context/contexts';
import Brand from '../common/Brand';
import LoadingSpinner from '../common/LoadingSpinner';
import NavBar from './NavBar';

// Mint frame with navigation on the left and one full-width work surface.
// Below lg the navigation becomes a drawer.
export default function AppShell() {
  const { loadChats } = useContext(ChatContext);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => { loadChats(); }, [loadChats]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <div className="h-dvh flex flex-col lg:flex-row bg-mint-200">
      <header className="lg:hidden flex items-center justify-between px-3 py-2">
        <Brand to="/dashboard" />
        <button onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen} className="btn-icon hover:bg-mint-50">
          <Menu className="w-6 h-6" />
        </button>
      </header>

      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-deep/60" onClick={() => setMenuOpen(false)} />
      )}
      <aside className={`fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] bg-mint-200 transition-[transform,visibility] duration-200
        lg:static lg:w-64 lg:visible lg:translate-x-0 lg:flex-shrink-0
        ${menuOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'}`}>
        <button onClick={() => setMenuOpen(false)} aria-label="Close menu" className="lg:hidden btn-icon absolute right-2 top-3">
          <X className="w-5 h-5" />
        </button>
        <NavBar onNavigate={() => setMenuOpen(false)} />
      </aside>

      <main className="flex-1 min-w-0 min-h-0 bg-mint-50 rounded-t-3xl lg:rounded-3xl lg:my-3 lg:mr-3 overflow-hidden">
        <Suspense fallback={<div className="h-full flex items-center justify-center"><LoadingSpinner /></div>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
