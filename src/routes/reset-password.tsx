import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
export const Route = createFileRoute('/reset-password')({ head: () => ({ meta: [{ title: 'Reset password — Spendly' }, { name: 'robots', content: 'noindex' }] }), component: ResetPassword });
function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError('Password needs at least 8 characters');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) setError(error.message); else navigate({ to: '/', replace: true });
  }
  return <div className="flex min-h-screen items-center justify-center bg-background px-4"><section className="panel w-full max-w-sm"><h1 className="text-xl font-bold">Choose a new password</h1><form onSubmit={submit} className="mt-6 space-y-4"><div className="space-y-1.5"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></div>{error && <p role="alert" className="text-xs text-destructive">{error}</p>}<Button type="submit" className="w-full">Save password</Button></form></section></div>;
}
