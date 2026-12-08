import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader } from '@/components/ui/dialog';
import { useFinance } from './store';
import { budgetSchema, categories, goalSchema, methods, money, today, transactionSchema, type Transaction, type Budget, type Goal, type FinanceData } from './model';

export type EditorState = { kind: 'transaction'; item?: Transaction } | { kind: 'budget'; item?: Budget } | { kind: 'goal'; item?: Goal } | { kind: 'contribute'; item: Goal } | { kind: 'note'; date: string } | { kind: 'delete'; collection: 'transactions' | 'budgets' | 'goals'; id: string; name: string } | { kind: 'import'; data: FinanceData };
export function Field({ label, name, children, full = false }: { label: string; name: string; children: ReactNode; full?: boolean }) { return <div className={`form-field ${full ? 'full' : ''}`}><label htmlFor={name}>{label}</label>{children}</div>; }
export function Editor({ state, onClose }: { state: EditorState; onClose: () => void }) {
  const { data, setData, month, demo } = useFinance();
  const [type, setType] = useState<'income' | 'expense'>(state.kind === 'transaction' ? state.item?.type ?? 'expense' : 'expense');
  const [error, setError] = useState('');
  const title = state.kind === 'transaction' ? `${state.item ? 'Edit' : 'Add'} transaction` : state.kind === 'budget' ? `${state.item ? 'Edit' : 'Create'} budget` : state.kind === 'goal' ? `${state.item ? 'Edit' : 'New'} savings goal` : state.kind === 'contribute' ? 'A little closer to your goal' : state.kind === 'note' ? 'Your daily note' : state.kind === 'delete' ? `Delete ${state.collection === 'transactions' ? 'transaction' : state.collection === 'budgets' ? 'budget' : 'goal'}?` : 'Replace data with this backup?';
  const description = state.kind === 'delete' ? `“${state.name}” will be permanently removed from ${demo ? 'this sample account' : 'your account'}.` : state.kind === 'import' ? `This replaces all ${demo ? 'demo' : 'personal'} transactions, budgets, goals, notes, and settings. Export your current data first if you want to keep it.` : state.kind === 'contribute' ? state.item.name : state.kind === 'note' ? new Date(`${state.date}T12:00:00`).toLocaleDateString('en-US', { dateStyle: 'long' }) : 'The little details that make the big picture.';
  const defaultDate = today().startsWith(month) ? today() : `${month}-01`;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    const form = new FormData(event.currentTarget);
    const str = (key: string) => String(form.get(key) ?? '');
    const number = (key: string) => Number(form.get(key));
    if (state.kind === 'transaction') {
      const parsed = transactionSchema.safeParse({ id: state.item?.id ?? crypto.randomUUID(), description: str('description'), amount: number('amount'), type, category: str('category'), date: str('date'), method: str('method') });
      if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Please check the transaction details.'); return; }
      setData(d => ({ ...d, transactions: state.item ? d.transactions.map(t => t.id === parsed.data.id ? parsed.data : t) : [...d.transactions, parsed.data] }));
    } else if (state.kind === 'budget') {
      const parsed = budgetSchema.safeParse({ id: state.item?.id ?? crypto.randomUUID(), category: str('category'), amount: number('amount'), month: str('month') });
      if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Please check the budget details.'); return; }
      if (data.budgets.some(b => b.month === parsed.data.month && b.category === parsed.data.category && b.id !== parsed.data.id)) { setError('A budget already exists for this category and month. Edit that budget instead.'); return; }
      setData(d => ({ ...d, budgets: state.item ? d.budgets.map(b => b.id === parsed.data.id ? parsed.data : b) : [...d.budgets, parsed.data] }));
    } else if (state.kind === 'goal') {
      const parsed = goalSchema.safeParse({ id: state.item?.id ?? crypto.randomUUID(), name: str('name'), target: number('target'), saved: state.item?.saved ?? number('saved'), date: str('date') });
      if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Please check the goal details.'); return; }
      setData(d => ({ ...d, goals: state.item ? d.goals.map(g => g.id === parsed.data.id ? parsed.data : g) : [...d.goals, parsed.data] }));
    } else if (state.kind === 'contribute') {
      const amount = number('amount');
      if (!Number.isFinite(amount) || amount <= 0 || state.item.saved + amount > 1e12) { setError('Enter a positive contribution within the supported amount.'); return; }
      setData(d => ({ ...d, goals: d.goals.map(g => g.id === state.item.id ? { ...g, saved: Math.round((g.saved + amount) * 100) / 100 } : g) }));
    } else if (state.kind === 'note') {
      const note = str('note').trim();
      if (note.length > 2000) { setError('Notes must be 2,000 characters or fewer.'); return; }
      setData(d => { const notes = { ...d.notes }; if (note) notes[state.date] = note; else delete notes[state.date]; return { ...d, notes }; });
    } else if (state.kind === 'delete') {
      setData(d => ({ ...d, [state.collection]: d[state.collection].filter(item => item.id !== state.id) }));
    } else if (state.kind === 'import') setData(state.data);
    toast.success(state.kind === 'delete' ? 'Removed from your account' : state.kind === 'import' ? 'Backup imported successfully' : state.kind === 'contribute' ? 'Contribution added. Keep going!' : 'Saved successfully');
    onClose();
  }
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="dialog-scroll"><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader><form onSubmit={submit}>
    {state.kind === 'transaction' && <><div className="type-segment"><Button type="button" variant="ghost" className={type === 'expense' ? 'chosen' : ''} onClick={() => setType('expense')}><ArrowUpRight />Expense</Button><Button type="button" variant="ghost" className={type === 'income' ? 'chosen' : ''} onClick={() => setType('income')}><ArrowDownLeft />Income</Button></div><div className="form-grid"><Field label="Description" name="description" full><Input id="description" name="description" required maxLength={150} placeholder={type === 'income' ? 'Monthly salary' : 'Coffee with a friend'} defaultValue={state.item?.description ?? ''} autoFocus /></Field><Field label={`Amount (${data.profile.currency})`} name="amount"><Input id="amount" name="amount" type="number" min="0.01" max="1000000000000" step="0.01" required placeholder="0.00" defaultValue={state.item?.amount} /></Field><Field label="Category" name="category"><select id="category" name="category" className="select-field" defaultValue={state.item?.category ?? (type === 'income' ? 'Salary' : 'Food & dining')} key={type}>{categories.map(c => <option key={c}>{c}</option>)}</select></Field><Field label="Date" name="date"><Input id="date" name="date" type="date" required defaultValue={state.item?.date ?? defaultDate} /></Field><Field label="Payment method" name="method"><select id="method" name="method" className="select-field" defaultValue={state.item?.method ?? 'Debit card'}>{methods.map(m => <option key={m}>{m}</option>)}</select></Field></div></>}
    {state.kind === 'budget' && <div className="form-grid"><Field label="Category" name="category" full><select id="category" name="category" className="select-field" defaultValue={state.item?.category ?? 'Food & dining'}>{categories.map(c => <option key={c}>{c}</option>)}</select></Field><Field label={`Monthly limit (${data.profile.currency})`} name="amount"><Input id="amount" name="amount" type="number" min="0.01" max="1000000000000" step="0.01" required defaultValue={state.item?.amount} placeholder="500.00" /></Field><Field label="Month" name="month"><Input id="month" name="month" type="month" required defaultValue={state.item?.month ?? month} /></Field></div>}
    {state.kind === 'goal' && <div className="form-grid"><Field label="Goal name" name="name" full><Input id="name" name="name" required maxLength={100} defaultValue={state.item?.name ?? ''} placeholder="A place to call home" /></Field><Field label={`Target (${data.profile.currency})`} name="target"><Input id="target" name="target" type="number" min="0.01" max="1000000000000" step="0.01" required defaultValue={state.item?.target} placeholder="5000.00" /></Field><Field label="Target date" name="date"><Input id="date" name="date" type="date" required defaultValue={state.item?.date ?? `${Number(month.slice(0, 4)) + 1}-06-01`} /></Field>{!state.item && <Field label={`Already saved (${data.profile.currency})`} name="saved" full><Input id="saved" name="saved" type="number" min="0" max="1000000000000" step="0.01" required defaultValue={0} /></Field>}</div>}
    {state.kind === 'contribute' && <><div className="my-4 rounded-md bg-secondary p-4 text-sm">{money(state.item.saved, data.profile.currency)} saved of {money(state.item.target, data.profile.currency)}</div><Field label={`Contribution (${data.profile.currency})`} name="amount"><Input id="amount" name="amount" type="number" min="0.01" max="1000000000000" step="0.01" required placeholder="100.00" autoFocus /></Field><p className="mt-3 text-[11px] leading-5 text-muted-foreground">Earmarked savings — this does not create an expense or change your balance.</p></>}
    {state.kind === 'note' && <Textarea name="note" aria-label="Daily note" maxLength={2000} rows={5} defaultValue={data.notes[state.date] ?? ''} placeholder="A little moment worth remembering…" />}
    {state.kind === 'import' && <div className="my-4 rounded-md bg-muted p-4 text-xs leading-7"><strong>{state.data.profile.name || 'Personal account'}</strong><br/>{state.data.transactions.length} transactions · {state.data.budgets.length} budgets · {state.data.goals.length} goals<br/>{Object.keys(state.data.notes).length} daily notes · {state.data.profile.currency}</div>}
    {error && <p role="alert" className="form-error">{error}</p>}<div className="form-actions"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" variant={state.kind === 'delete' || state.kind === 'import' ? 'destructive' : 'default'}>{state.kind === 'delete' ? 'Delete' : state.kind === 'import' ? 'Replace & import' : state.kind === 'contribute' ? <><Plus />Add contribution</> : 'Save changes'}</Button></div>
  </form></DialogContent></Dialog>;
}
