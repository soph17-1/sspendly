import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { LockKeyhole } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Brand } from './ui';
import { useFinance } from './store';

const signUpSchema = z.object({
  username: z.string().trim().min(3, 'Username needs at least 3 characters').max(30, 'Username must be 30 characters or less').regex(/^[a-zA-Z0-9_.-]+$/, 'Use letters, numbers, dots, dashes or underscores'),
  email: z.string().trim().email('Enter a valid email').max(255),
  password: z.string().min(8, 'Password needs at least 8 characters').max(72),
});
const signInSchema = z.object({ email: z.string().trim().email('Enter a valid email').max(255), password: z.string().min(1, 'Enter your password').max(72) });

export function AuthPage() {
  const { user } = useFinance();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (user) navigate({ to: '/', replace: true }); }, [user, navigate]);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [key]: e.target.value }));
  async function forgot() {
    setError(''); setMessage('');
    const email = z.string().trim().email().safeParse(form.email);
    if (!email.success) return setError('Enter your email above first');
    const { error } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) setError(error.message); else setMessage('If that email has an account, a reset link is on its way.');
  }
  async function submit(e: FormEvent) {
    e.preventDefault(); setError(''); setMessage('');
    if (mode === 'signup') {
      const parsed = signUpSchema.safeParse(form);
      if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Check your details');
      setBusy(true);
      const { data: taken } = await supabase.rpc('username_taken', { name: parsed.data.username });
      if (taken) { setBusy(false); return setError('That username is already taken'); }
      const { data, error } = await supabase.auth.signUp({ email: parsed.data.email, password: parsed.data.password, options: { emailRedirectTo: window.location.origin, data: { username: parsed.data.username } } });
      setBusy(false);
      if (error) return setError(error.message);
      if (!data.session) { setMessage('Almost there! Check your email to confirm your account, then sign in.'); setMode('signin'); }
    } else {
      const parsed = signInSchema.safeParse(form);
      if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Check your details');
      setBusy(true);
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      setBusy(false);
      if (error) setError(error.message === 'Invalid login credentials' ? 'Email or password is incorrect' : error.message);
    }
  }
  return <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
    <div className="w-full max-w-md">
      <section className="panel p-8 sm:p-10">
        <div className="flex justify-center"><Link to="/"><Brand /></Link></div>
        <h1 className="mt-7 text-center text-2xl font-bold">{mode === 'signin' ? 'Welcome back' : 'Create your profile'}</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">{mode === 'signin' ? 'Sign in to pick up right where you left off.' : 'Your finances will be saved to your account for next time.'}</p>
        <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
          {mode === 'signup' && <div className="space-y-1.5"><Label htmlFor="username">Username</Label><Input id="username" autoComplete="username" value={form.username} onChange={set('username')} /></div>}
          <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} /></div>
          <div className="space-y-1.5"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} /></div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          {message && <p role="status" className="text-xs text-primary">{message}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}</Button>
        </form>
        {mode === 'signin' && <p className="mt-4 text-center"><button type="button" className="text-sm text-muted-foreground underline" onClick={forgot}>Forgot password?</button></p>}
        <p className="mt-6 text-center text-sm text-muted-foreground">{mode === 'signin' ? 'New to Spendly?' : 'Already have a profile?'} <button type="button" className="font-semibold text-primary" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); }}>{mode === 'signin' ? 'Create an account' : 'Sign in'}</button></p>
      </section>
      <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground"><LockKeyhole className="size-3" />Only you can see your saved finances.</p>
      <p className="mt-2 text-center"><Link to="/" className="text-xs text-muted-foreground underline">Continue without an account</Link></p>
    </div>
  </div>;
}
