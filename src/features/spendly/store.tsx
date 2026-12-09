import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type Dispatch, type SetStateAction } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { backupSchema, demoData, emptyData, today, type FinanceData } from './model';

const STORAGE_KEY = 'spendly-finances-v1';
type Store = { data: FinanceData; setData: Dispatch<SetStateAction<FinanceData>>; demo: boolean; startDemo: () => void; exitDemo: () => void; month: string; setMonth: Dispatch<SetStateAction<string>>; ready: boolean; storageError: string; user: User | null; username: string; signOut: () => Promise<void> };
const FinanceContext = createContext<Store | null>(null);
export function FinanceProvider({ children }: { children: ReactNode }) {
  // Guest data lives in this browser; account data lives in Lovable Cloud and is never written to browser storage.
  const [local, setLocal] = useState<FinanceData>(emptyData);
  const [cloud, setCloud] = useState<FinanceData | null>(null);
  const [sample, setSample] = useState<FinanceData | null>(null);
  const [localReady, setLocalReady] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState('');
  const [storageError, setStorageError] = useState('');
  const [month, setMonth] = useState('2026-12');
  const loadedFor = useRef<string | null>(null);
  const localRef = useRef(local); localRef.current = local;

  useEffect(() => {
    setMonth(today().slice(0, 7));
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) { const parsed = backupSchema.safeParse(JSON.parse(saved)); if (parsed.success) setLocal(parsed.data); else setStorageError('Saved data could not be read. Export a backup before making changes.'); }
    } catch { setStorageError('Browser storage is unavailable. Changes may not be saved; export a backup.'); }
    setLocalReady(true);
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'TOKEN_REFRESHED') return;
      setUser(session?.user ?? null);
      if (!session) { loadedFor.current = null; setCloud(null); setUsername(''); setAuthReady(true); }
    });
    supabase.auth.getSession().then(({ data }) => { if (!data.session) setAuthReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Load the account's saved finances; the first time, carry over this browser's data into the new account.
  useEffect(() => {
    if (!user || !localReady || loadedFor.current === user.id) return;
    loadedFor.current = user.id;
    setAuthReady(false);
    (async () => {
      const [{ data: profile }, { data: row, error }] = await Promise.all([
        supabase.from('profiles').select('username').eq('id', user.id).maybeSingle(),
        supabase.from('finances').select('data').eq('user_id', user.id).maybeSingle(),
      ]);
      setUsername(profile?.username ?? '');
      if (error) { setStorageError('Your saved finances could not be loaded. Please refresh to try again.'); setAuthReady(true); return; }
      const parsed = row ? backupSchema.safeParse(row.data) : null;
      if (parsed?.success) setCloud(parsed.data);
      else { const initial = localRef.current; setCloud(initial); await supabase.from('finances').upsert({ user_id: user.id, data: initial }); }
      setAuthReady(true);
    })();
  }, [user, localReady]);

  useEffect(() => {
    if (!localReady || storageError || user) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(local)); }
    catch { setStorageError('Your browser could not save changes. Export a backup to keep your data.'); }
  }, [local, localReady, storageError, user]);

  useEffect(() => {
    if (!user || !cloud || loadedFor.current !== user.id) return;
    const timer = setTimeout(async () => {
      const { error } = await supabase.from('finances').upsert({ user_id: user.id, data: cloud, updated_at: new Date().toISOString() });
      setStorageError(error ? 'Your latest changes could not be saved to your account. Check your connection.' : '');
    }, 600);
    return () => clearTimeout(timer);
  }, [cloud, user]);

  const personal = user ? (cloud ?? emptyData()) : local;
  const data = sample ?? personal;
  const ready = localReady && authReady && (!user || cloud !== null);
  useEffect(() => { document.documentElement.classList.toggle('dark', data.profile.theme === 'dark'); }, [data.profile.theme]);
  const setData: Dispatch<SetStateAction<FinanceData>> = update => {
    if (sample) setSample(current => { const previous = current ?? emptyData(); return typeof update === 'function' ? update(previous) : update; });
    else if (user) setCloud(current => { const previous = current ?? emptyData(); return typeof update === 'function' ? update(previous) : update; });
    else setLocal(update);
  };
  const signOut = async () => { setSample(null); await supabase.auth.signOut(); };
  return <FinanceContext.Provider value={{ data, setData, demo: sample !== null, startDemo: () => setSample(demoData(month)), exitDemo: () => setSample(null), month, setMonth, ready, storageError, user, username, signOut }}>{children}</FinanceContext.Provider>;
}
export function useFinance() { const value = useContext(FinanceContext); if (!value) throw new Error('FinanceProvider is required'); return value; }
