import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable/index';
import '@lovable.dev/cloud-auth-js/styles.css';
import { useAccount } from '@/components/AccountProvider';
import { AccountPage, accountHead } from '@/components/AccountPage';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
export const Route = createFileRoute('/auth')({ head: () => accountHead('Your account', 'Create a SpeakRacer account or sign in to your profile and race statistics.'), component: Auth });
function Auth() {
 const [mode, setMode] = useState<'signup' | 'signin' | 'forgot'>('signup');
 const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [name, setName] = useState('');
 const [newsletter, setNewsletter] = useState(true); const [terms, setTerms] = useState(true);
 const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
 const { user } = useAccount(); const navigate = Route.useNavigate();
 useEffect(() => { if (user) void navigate({ to: '/profile', replace: true }); }, [user, navigate]);
 const submit = async (event: FormEvent) => {
  event.preventDefault(); setBusy(true); setMessage('');
  try {
   if (mode === 'signup') { const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name.trim(), newsletter_subscribed: newsletter, terms_accepted: terms }, emailRedirectTo: window.location.origin } }); if (error) throw error; if (!data.session) setMessage('Check your email to confirm your account before signing in.'); }
   else if (mode === 'signin') { const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error; }
   else { const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }); if (error) throw error; setMessage('If an account exists for this email, a password reset link is on its way.'); }
  } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not continue. Try again.'); } finally { setBusy(false); }
 };
 const social = async (provider: 'google' | 'lovable') => { setBusy(true); try { const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` }); if (result.error) throw result.error; } catch (e) { toast.error(e instanceof Error ? e.message : 'Sign-in failed.'); } finally { setBusy(false); } };
 return <AccountPage title={mode === 'signup' ? 'Create your account' : mode === 'signin' ? 'Welcome back' : 'Reset your password'}><div className="max-w-md space-y-6">
 {mode !== 'forgot' && <div className="flex gap-2"><Button variant={mode === 'signup' ? 'game' : 'gameOutline'} onClick={() => { setMode('signup'); setMessage(''); }}>Sign up</Button><Button variant={mode === 'signin' ? 'game' : 'gameOutline'} onClick={() => { setMode('signin'); setMessage(''); }}>Sign in</Button></div>}
 <form onSubmit={submit} className="space-y-4">
 {mode === 'signup' && <div className="space-y-2"><Label htmlFor="display-name">Display name</Label><Input id="display-name" value={name} onChange={e => setName(e.target.value)} required maxLength={40} minLength={1} autoComplete="nickname" /></div>}
 <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></div>
  {mode !== 'forgot' && <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></div>}
  {mode === 'signup' && <div className="space-y-3">
  <div className="flex items-center gap-2"><Checkbox id="newsletter" checked={newsletter} onCheckedChange={v => setNewsletter(v === true)} /><Label htmlFor="newsletter" className="font-normal">Subscribe to our newsletter</Label></div>
  <div className="flex items-center gap-2"><Checkbox id="terms" checked={terms} onCheckedChange={v => setTerms(v === true)} /><Label htmlFor="terms" className="font-normal">Accept our terms of services</Label></div>
  </div>}
 {message && <p role="status" className="text-sm">{message}</p>}
 <Button variant="game" type="submit" disabled={busy} className="h-11 w-full">{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'signin' ? 'Sign in' : 'Send reset link'}</Button>
 </form>
 <Button variant="link" onClick={() => { setMode(mode === 'forgot' ? 'signin' : 'forgot'); setMessage(''); }}>{mode === 'forgot' ? 'Back to sign in' : 'Forgot password?'}</Button>
 {mode !== 'forgot' && <div className="space-y-3 border-t border-border pt-5"><Button variant="outline" className="google-auth-button h-10 w-full" disabled={busy} onClick={() => void social('google')}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Continue with Google</Button><Button className="lovable-auth-button w-full" disabled={busy} onClick={() => void social('lovable')}>Continue with Lovable</Button></div>}
 </div></AccountPage>;
}
