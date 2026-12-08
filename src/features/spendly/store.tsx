import { createContext, useContext, useEffect, useState, type ReactNode, type Dispatch, type SetStateAction } from 'react';
import { backupSchema, demoData, emptyData, today, type FinanceData } from './model';

const STORAGE_KEY = 'spendly-finances-v1';
type Store = { data: FinanceData; setData: Dispatch<SetStateAction<FinanceData>>; demo: boolean; startDemo: () => void; exitDemo: () => void; month: string; setMonth: Dispatch<SetStateAction<string>>; ready: boolean; storageError: string };
const FinanceContext = createContext<Store | null>(null);
export function FinanceProvider({ children }: { children: ReactNode }) {
  const [personal, setPersonal] = useState<FinanceData>(emptyData);
  const [sample, setSample] = useState<FinanceData | null>(null);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [month, setMonth] = useState('2026-12');
  useEffect(() => {
    setMonth(today().slice(0, 7));
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) { const parsed = backupSchema.safeParse(JSON.parse(saved)); if (parsed.success) setPersonal(parsed.data); else setStorageError('Saved data could not be read. Export a backup before making changes.'); }
    } catch { setStorageError('Browser storage is unavailable. Changes may not be saved; export a backup.'); }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready || storageError) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(personal)); }
    catch { setStorageError('Your browser could not save changes. Export a backup to keep your data.'); }
  }, [personal, ready, storageError]);
  const data = sample ?? personal;
  useEffect(() => { document.documentElement.classList.toggle('dark', data.profile.theme === 'dark'); }, [data.profile.theme]);
  const setData: Dispatch<SetStateAction<FinanceData>> = update => {
    if (sample) setSample(current => { const previous = current ?? emptyData(); return typeof update === 'function' ? update(previous) : update; });
    else setPersonal(update);
  };
  return <FinanceContext.Provider value={{ data, setData, demo: sample !== null, startDemo: () => setSample(demoData(month)), exitDemo: () => setSample(null), month, setMonth, ready, storageError }}>{children}</FinanceContext.Provider>;
}
export function useFinance() { const value = useContext(FinanceContext); if (!value) throw new Error('FinanceProvider is required'); return value; }
