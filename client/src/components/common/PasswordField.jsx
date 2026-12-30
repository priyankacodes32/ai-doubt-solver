import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function PasswordField(props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input {...props} type={visible ? 'text' : 'password'} className="input-field pr-14" />
      <button type="button" onClick={() => setVisible(v => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="btn-icon absolute right-1 top-1/2 -translate-y-1/2">
        {visible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
      </button>
    </div>
  );
}
