// The assistant's presence: still when idle, breathing while it works
export default function Orb({ className = 'w-9 h-9', active = false }) {
  return (
    <span className={`relative inline-block flex-shrink-0 ${className}`} aria-hidden="true">
      {active && <span className="absolute inset-0 rounded-full bg-mint-400 animate-ripple" />}
      <span className={`orb absolute inset-0 ${active ? 'animate-breathe' : ''}`} />
    </span>
  );
}
