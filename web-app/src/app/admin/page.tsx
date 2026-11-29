"use client";

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LockKeyhole } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setIsSubmitting(true);
    try {
      const response = await fetch('/api/admin-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to sign in.');
      router.replace('/dashboard'); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to sign in.'); }
    finally { setIsSubmitting(false); }
  }

  return <main className="min-h-screen bg-black text-zinc-100 flex items-center justify-center px-4"><form onSubmit={handleSubmit} className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-950 p-7 space-y-5 shadow-2xl"><div className="text-center space-y-2"><div className="mx-auto w-12 h-12 rounded-xl border border-blue-900 bg-blue-950/50 text-blue-400 flex items-center justify-center"><LockKeyhole className="w-5 h-5" /></div><h1 className="text-xl font-bold">Admin sign in</h1><p className="text-sm text-zinc-400">Enter the admin password to open the dashboard.</p></div><div className="space-y-2"><label htmlFor="admin-password" className="text-xs font-medium text-zinc-300">Password</label><input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2.5 text-sm outline-none focus:border-blue-500" /></div>{error && <p role="alert" className="text-sm text-red-400">{error}</p>}<button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60">{isSubmitting ? 'Checking…' : 'Unlock dashboard'}</button><a href="/" className="block text-center text-xs text-zinc-500 hover:text-zinc-300">Back to home</a></form></main>;
}
