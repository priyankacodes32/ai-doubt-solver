import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthContext } from '../context/contexts';
import AuthLayout from '../components/Layout/AuthLayout';
import PasswordField from '../components/common/PasswordField';
import toast from 'react-hot-toast';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue learning">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="email" className="field-label">Email</label>
          <input id="email" type="email" name="email" value={form.email} onChange={handleChange}
            placeholder="you@example.com" className="input-field" required autoComplete="email" />
        </div>
        <div>
          <label htmlFor="password" className="field-label">Password</label>
          <PasswordField id="password" name="password" value={form.password} onChange={handleChange}
            required autoComplete="current-password" />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full !min-h-[48px]">
          {loading
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</>
            : 'Sign in'}
        </button>
      </form>

      <p className="text-ink-600 mt-6">
        New here?{' '}
        <Link to="/register" className="text-mint-700 font-normal underline underline-offset-4">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
