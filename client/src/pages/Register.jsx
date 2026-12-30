import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthContext } from '../context/contexts';
import AuthLayout from '../components/Layout/AuthLayout';
import PasswordField from '../components/common/PasswordField';
import SubjectPicker from '../components/common/SubjectPicker';
import toast from 'react-hot-toast';

const GRADES = ['8th', '9th', '10th', '11th', '12th', 'College', 'Other'];

export default function Register() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', grade: 'Other', subjects: [],
  });
  const [loading, setLoading] = useState(false);
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created! Welcome aboard!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start solving doubts with AI">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid sm:grid-cols-[1fr_9rem] gap-5">
          <div>
            <label htmlFor="name" className="field-label">Name</label>
            <input id="name" type="text" name="name" value={form.name} onChange={handleChange}
              className="input-field" required autoComplete="name" />
          </div>
          <div>
            <label htmlFor="grade" className="field-label">Grade</label>
            <select id="grade" name="grade" value={form.grade} onChange={handleChange} className="input-field">
              {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="email" className="field-label">Email</label>
          <input id="email" type="email" name="email" value={form.email} onChange={handleChange}
            placeholder="you@example.com" className="input-field" required autoComplete="email" />
        </div>
        <div>
          <label htmlFor="password" className="field-label">Password</label>
          <PasswordField id="password" name="password" value={form.password} onChange={handleChange}
            placeholder="At least 6 characters" required autoComplete="new-password" />
        </div>

        <SubjectPicker label="Subjects you study" hint="Optional" selected={form.subjects}
          onChange={(subjects) => setForm(p => ({ ...p, subjects }))} />

        <button type="submit" disabled={loading} className="btn-primary w-full !min-h-[48px]">
          {loading
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating account...</>
            : 'Create account'}
        </button>
      </form>

      <p className="text-ink-600 mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-mint-700 font-normal underline underline-offset-4">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
