import { createContext } from 'react';

// Kept apart from the providers so React Fast Refresh works on those files
export const AuthContext = createContext(null);
export const ChatContext = createContext(null);
