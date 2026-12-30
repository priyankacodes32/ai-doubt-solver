import { useSyncExternalStore } from 'react';

// index.html applies the saved theme before the first paint; keep the key in step
const KEY = 'theme';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;
const listeners = new Set();

const getTheme = () => (root.classList.contains('dark') ? 'dark' : 'light');

const apply = (theme) => {
  root.classList.toggle('dark', theme === 'dark');
  listeners.forEach(listener => listener());
};

// The student's own choice wins; until there is one, follow the device
const applyPreferred = () => apply(localStorage.getItem(KEY) || (systemDark.matches ? 'dark' : 'light'));

systemDark.addEventListener('change', applyPreferred);
window.addEventListener('storage', (e) => { if (e.key === KEY) applyPreferred(); });

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const toggleTheme = () => {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  localStorage.setItem(KEY, next);
  apply(next);
};

export const useTheme = () => ({ theme: useSyncExternalStore(subscribe, getTheme), toggleTheme });
