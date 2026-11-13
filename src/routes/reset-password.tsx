import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AccountPage, accountHead } from '@/components/AccountPage';
import { useAccount } from '@/components/AccountProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
export const Route = createFileRoute('/reset-password')({ head: () => accountHead('Reset password', 'Set a new password for your SpeakRacer account.'), component: ResetPassword });
function ResetPassword() {
 const [recovery, setRecovery] = useState(false); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
 const { user } = useAccount(); const navigate = Route.useNavigate();
 useEffect(() => { const isRecovery = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery'; if (isRecovery) { sessionStorage.setItem('speakracer-recovery', 'true'); setRecovery(true); } else setRecovery(sessionStorage.getItem('speakracer-recovery') === 'true'); }, []);
 const submit = async (e: FormEvent) => { e.preventDefault(); if (password !== confirm) { setMessage('Passwords do not match.'); return; } setBusy(true); try { const { error } = await supabase.auth.updateUser({ password }); if (error) throw error; sessionStorage.removeItem('speakracer-recovery'); await navigate({ to: '/profile', replace: true }); } catch (e) { setMessage(e instanceof Error ? e.message : 'Password reset failed.'); } finally { setBusy(false); } };
 return <AccountPage title="Set a new password">{recovery && user ? <form className="max-w-md space-y-4" onSubmit={submit}><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /><Label htmlFor="confirm-password">Confirm password</Label><Input id="confirm-password" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} />{message && <p role="alert">{message}</p>}<Button type="submit" variant="game" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</Button></form> : <p role="status">Open the password reset link from your email. If it has expired, request a new link from the sign-in page.</p>}</AccountPage>;
}
