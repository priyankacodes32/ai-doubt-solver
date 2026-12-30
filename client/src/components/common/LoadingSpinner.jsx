import Orb from './Orb';

export default function LoadingSpinner({ fullScreen = false }) {
  return (
    <div role="status"
      className={`flex items-center justify-center ${fullScreen ? 'min-h-dvh bg-mint-200' : ''}`}>
      <Orb className="w-10 h-10" active />
      <span className="sr-only">Loading...</span>
    </div>
  );
}
