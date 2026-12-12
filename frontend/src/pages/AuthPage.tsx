import { useState, type FormEvent } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ArrowUpRight, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';
import { Brand } from '../components/Shared';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../lib/api';

export function AuthPage({ register = false }: { register?: boolean }) {
  const { login, register: join } = useAuth();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get('name') || '').trim();
    const email = String(f.get('email') || '').trim();
    const password = String(f.get('password') || '');

    setBusy(true);
    try {
      if (register) {
        await join(name, email, password);
        toast.success('Account created! Welcome to SpendWise.');
      } else {
        await login(email, password);
        toast.success('Welcome back!');
      }
      navigate('/overview');
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <section className="auth-art">
        <Brand />
        <div>
          <p className="eyebrow">TRACK SMARTER. SPEND BETTER.</p>
          <h1>
            Financial clarity,
            <br />
            every day.
          </h1>
          <p>A personal finance workspace designed around calmer decisions.</p>
        </div>
        <div className="auth-quote">
          <BarChart3 />
          <span>“Small habits. A clearer financial future.”</span>
        </div>
      </section>

      <section className="auth-form">
        <NavLink to="/" className="back">
          ← Back to home
        </NavLink>
        <div className="form-wrap">
          <Brand />
          <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
          <p>
            {register
              ? 'Start building a healthier relationship with money.'
              : 'Sign in to your SpendWise workspace.'}
          </p>

          <form onSubmit={handleSubmit}>
            {register && (
              <label>
                Display name
                <input
                  required
                  name="name"
                  placeholder="Your name"
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                />
              </label>
            )}
            <label>
              Email address
              <input
                required
                type="email"
                name="email"
                placeholder="you@example.com"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
              />
            </label>
            <label>
              Password
              <div className="password">
                <input
                  required
                  name="password"
                  minLength={8}
                  maxLength={100}
                  type={show ? 'text' : 'password'}
                  placeholder="At least 8 characters"
                  autoComplete={register ? 'new-password' : 'current-password'}
                />
                <button
                  type="button"
                  aria-pressed={show}
                  onClick={() => setShow((prev) => !prev)}
                >
                  {show ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>
            <button type="submit" disabled={busy} className="button primary submit">
              {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}{' '}
              <ArrowUpRight size={17} />
            </button>
          </form>

          <p className="switch">
            {register ? 'Already have an account?' : 'New to SpendWise?'}{' '}
            <NavLink to={register ? '/login' : '/register'}>
              {register ? 'Sign in' : 'Create an account'}
            </NavLink>
          </p>
        </div>
      </section>
    </main>
  );
}
