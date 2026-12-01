'use client';
import { useEffect, useState } from 'react';
import { supabaseClient } from '@/lib/supabase';

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [pwd, setPwd] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const sb = supabaseClient();
    sb.auth.getSession().then(({ data }) => {
      setSignedIn(!!data.session);
      setReady(true);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const sb = supabaseClient();
    if (mode === 'signin') {
      const { error } = await sb.auth.signInWithPassword({ email, password: pwd });
      if (error) setMsg(error.message);
    } else {
      const { error } = await sb.auth.signUp({ email, password: pwd });
      if (error) setMsg(error.message);
      else setMsg('Check your email to confirm, then sign in.');
    }
  }

  if (!ready) return <div className="p-8 text-muted">Loading…</div>;

  if (!signedIn) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <form onSubmit={go} className="card w-full max-w-sm space-y-3">
          <h1 className="text-xl font-semibold">GXT Journal</h1>
          <p className="text-sm text-muted">{mode === 'signin' ? 'Sign in to continue' : 'Create your account'}</p>
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" value={pwd} onChange={e => setPwd(e.target.value)} required minLength={6} />
          </div>
          {msg && <div className="text-sm text-warn">{msg}</div>}
          <button className="btn btn-primary w-full justify-center">{mode === 'signin' ? 'Sign in' : 'Sign up'}</button>
          <button type="button" className="text-xs text-muted hover:text-white" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
            {mode === 'signin' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
          </button>
        </form>
      </div>
    );
  }

  return <>{children}</>;
}
