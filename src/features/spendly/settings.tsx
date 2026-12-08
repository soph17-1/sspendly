import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, Moon, ShieldCheck, Sun, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useFinance } from './store';
import { backupSchema, profileSchema } from './model';
import { Field, type EditorState } from './editor';

export function SettingsPage({ edit }: { edit: (state: EditorState) => void }) {
  const { data, setData, demo, ready } = useFinance();
  const fileInput = useRef<HTMLInputElement>(null);
  const [theme, setTheme] = useState(data.profile.theme); const [reminders, setReminders] = useState(data.profile.reminders); const [error, setError] = useState(''); const [reading, setReading] = useState(false);
  useEffect(() => { setTheme(data.profile.theme); setReminders(data.profile.reminders); }, [data.profile.theme, data.profile.reminders]);
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); const form = new FormData(event.currentTarget);
    const parsed = profileSchema.safeParse({ name: String(form.get('name') ?? '').trim(), startingBalance: Number(form.get('startingBalance')), currency: form.get('currency'), theme, monthlyPreference: Number(form.get('monthlyPreference')), reminders });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Please check your settings.'); return; }
    setData(d => ({ ...d, profile: parsed.data })); toast.success('Your settings are saved');
  }
  function exportBackup() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `spendly-${demo ? 'sample-' : ''}backup-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url); toast.success('Backup exported');
  }
  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; setError(''); setReading(true);
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('This backup is too large. The maximum size is 10 MB.');
      const json: unknown = JSON.parse(await file.text()); const parsed = backupSchema.safeParse(json);
      if (!parsed.success) throw new Error('This file is not a valid Spendly backup. Check its version, dates, amounts, and required fields. Nothing has been replaced.');
      edit({ kind: 'import', data: parsed.data });
    } catch (err) { setError(err instanceof SyntaxError ? 'This file is not valid JSON. Nothing has been replaced.' : err instanceof Error ? err.message : 'The file could not be read. Nothing has been replaced.'); }
    finally { input.value = ''; setReading(false); }
  }
  return <><form onSubmit={save} key={`${data.profile.name}:${data.profile.startingBalance}:${data.profile.currency}:${data.profile.monthlyPreference}`}><section className="settings-section"><h2>Personal details</h2><div className="form-grid"><Field label="Your name" name="name"><Input id="name" name="name" maxLength={100} placeholder="Your name" defaultValue={data.profile.name}/></Field><Field label="Currency" name="currency"><select id="currency" name="currency" className="select-field" defaultValue={data.profile.currency}><option value="USD">USD — US Dollar</option><option value="EUR">EUR — Euro</option><option value="GBP">GBP — British Pound</option><option value="MKD">MKD — Macedonian Denar</option><option value="CAD">CAD — Canadian Dollar</option><option value="AUD">AUD — Australian Dollar</option></select></Field><Field label="Starting balance" name="startingBalance"><Input id="startingBalance" name="startingBalance" type="number" min="-1000000000000" max="1000000000000" step="0.01" required defaultValue={data.profile.startingBalance}/></Field><Field label="Monthly spending preference" name="monthlyPreference"><Input id="monthlyPreference" name="monthlyPreference" type="number" min="0" max="1000000000000" step="0.01" required defaultValue={data.profile.monthlyPreference}/></Field></div><p className="mt-3 text-[11px] text-muted-foreground">Changing currency does not convert existing amounts. A spending preference of 0 means no preference.</p></section><section className="settings-section"><h2>Make it yours</h2><div className="setting-row"><div><h3>Appearance</h3><p>A little light, or a quieter evening.</p></div><div className="type-segment !mb-0 !w-48"><Button type="button" variant="ghost" className={theme === 'light' ? 'chosen' : ''} aria-pressed={theme === 'light'} onClick={() => setTheme('light')}><Sun/>Light</Button><Button type="button" variant="ghost" className={theme === 'dark' ? 'chosen' : ''} aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}><Moon/>Dark</Button></div></div><div className="setting-row"><div><h3>Monthly reminder</h3><p>A monthly check-in in your notifications. No email or push alerts.</p></div><Switch aria-label="Monthly reminder" checked={reminders} onCheckedChange={setReminders}/></div>{error && <p className="form-error" role="alert">{error}</p>}<Button type="submit" className="mt-2" disabled={!ready}>Save settings</Button></section></form><section className="settings-section"><h2>Your data, in your hands</h2><div className="setting-row"><div><h3>Complete backup</h3><p>Transactions, budgets, savings goals, daily notes, and settings.</p></div><Button variant="outline" onClick={exportBackup} disabled={!ready}><Download/>Export JSON</Button></div><div className="setting-row"><div><h3>Restore a backup</h3><p>A valid Spendly JSON backup replaces the current {demo ? 'sample' : 'personal'} account after confirmation.</p></div><Button variant="outline" onClick={() => fileInput.current?.click()} disabled={!ready || reading}><Upload/>{reading ? 'Checking…' : 'Import JSON'}</Button><input type="file" accept="application/json,.json" ref={fileInput} className="hidden" aria-label="Import backup file" onChange={importBackup}/></div><div className="mt-6 flex items-start gap-3 border-t border-border pt-5"><ShieldCheck className="size-5 shrink-0 text-success"/><p className="text-xs leading-6 text-muted-foreground">Your financial data stays in this browser. Clearing browser data removes it; keep an exported backup somewhere safe. No account or cloud sync is connected.</p></div></section></>;
}
