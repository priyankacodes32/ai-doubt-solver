import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ fullScreen = false }) {
  return (
    <div role="status"
      className={`flex items-center justify-center ${fullScreen ? 'min-h-screen bg-gray-50' : ''}`}>
      <Loader2 className="w-8 h-8 text-blue-600 animate-spin" aria-hidden="true" />
      <span className="sr-only">Loading...</span>
    </div>
  );
}
