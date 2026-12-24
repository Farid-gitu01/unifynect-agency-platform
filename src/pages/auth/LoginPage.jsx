import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, LogIn } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext.jsx';
import { UnifynectLogo } from '../../components/ui/UnifynectLogo.jsx';
import { FormField, INPUT_CLASS } from '../../components/forms/FormField.jsx';

export function LoginPage() {
  const { user, authChecked, login } = useAgency();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (authChecked && user) {
    const fallback = user.role === 'Client' ? '/client-portal' : '/';
    return <Navigate to={location.state?.from || fallback} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      const target =
        loggedInUser.role === 'Client'
          ? '/client-portal'
          : location.state?.from || '/';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080B0A] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#151A17] border border-white/[0.1] p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <UnifynectLogo />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#080B0A] border border-white/10 text-[10px] font-mono text-[#A3FF12]">
            <Lock className="w-3 h-3" /> HTTP-ONLY JWT
          </span>
        </div>

        <div>
          <h1 className="font-display text-2xl font-bold text-white">Sign in to Agency OS</h1>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Authenticate with your Unifynect account to access internal operations or your Client Portal.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Work Email" required>
            <input
              id="loginEmail"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@unifynect.in"
              className={INPUT_CLASS}
            />
          </FormField>

          <FormField label="Password" required>
            <input
              id="loginPassword"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={INPUT_CLASS}
            />
          </FormField>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-[#A3FF12] text-[#080B0A] font-display font-bold text-xs uppercase tracking-wider hover:brightness-110 disabled:opacity-50 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-white/[0.08] text-[11px] text-[#9CA3AF] leading-relaxed">
          Protected by server-side bcrypt verification, HTTP-only JWT cookies, CSRF validation, and role-based access control.
        </div>
      </div>
    </div>
  );
}
