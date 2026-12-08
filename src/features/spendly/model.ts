import { z } from 'zod';

export const categories = ['Food & dining', 'Shopping', 'Transport', 'Housing', 'Entertainment', 'Health', 'Travel', 'Salary', 'Freelance', 'Other'] as const;
export const methods = ['Debit card', 'Credit card', 'Bank transfer', 'Cash', 'Other'] as const;
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Enter a valid date');
const moneySchema = z.number().finite().nonnegative().max(1e12);
export const transactionSchema = z.object({ id: z.string().min(1), description: z.string().trim().min(1).max(150), amount: moneySchema.positive(), type: z.enum(['income', 'expense']), category: z.enum(categories), date: dateSchema, method: z.enum(methods) });
export const budgetSchema = z.object({ id: z.string().min(1), category: z.enum(categories), amount: moneySchema.positive(), month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) });
export const goalSchema = z.object({ id: z.string().min(1), name: z.string().trim().min(1).max(100), target: moneySchema.positive(), saved: moneySchema, date: dateSchema });
export const profileSchema = z.object({ name: z.string().max(100), startingBalance: z.number().finite().min(-1e12).max(1e12), currency: z.enum(['USD', 'EUR', 'GBP', 'MKD', 'CAD', 'AUD']), theme: z.enum(['light', 'dark']), monthlyPreference: moneySchema, reminders: z.boolean() });
export const backupSchema = z.object({ version: z.literal(1), transactions: z.array(transactionSchema).max(50000), budgets: z.array(budgetSchema).max(10000), goals: z.array(goalSchema).max(10000), notes: z.record(dateSchema, z.string().max(2000)), profile: profileSchema }).superRefine((data, ctx) => {
  for (const [name, rows] of [['transactions', data.transactions], ['budgets', data.budgets], ['goals', data.goals]] as const) {
    if (new Set(rows.map(row => row.id)).size !== rows.length) ctx.addIssue({ code: 'custom', message: `Duplicate ${name} identifiers` });
  }
  if (new Set(data.budgets.map(row => `${row.month}:${row.category}`)).size !== data.budgets.length) ctx.addIssue({ code: 'custom', message: 'Only one budget per category per month is allowed' });
});
export type Transaction = z.infer<typeof transactionSchema>;
export type Budget = z.infer<typeof budgetSchema>;
export type Goal = z.infer<typeof goalSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type FinanceData = z.infer<typeof backupSchema>;
export function emptyData(): FinanceData {
  return { version: 1, transactions: [], budgets: [], goals: [], notes: {}, profile: { name: '', startingBalance: 0, currency: 'USD', theme: 'light', monthlyPreference: 0, reminders: false } };
}
export function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
export function money(value: number, currency: string) { return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value); }
export function monthLabel(month: string) { return new Date(`${month}-15T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); }
export function shiftMonth(month: string, by: number) { const d = new Date(`${month}-15T12:00:00`); d.setMonth(d.getMonth() + by); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }
export function totals(data: FinanceData, month: string) {
  const monthly = data.transactions.filter(t => t.date.startsWith(month));
  const income = monthly.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = monthly.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = data.profile.startingBalance + data.transactions.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
  return { income, expenses, balance, savings: income - expenses, savingsRate: income > 0 ? (income - expenses) / income * 100 : 0 };
}
export function budgetSpent(data: FinanceData, budget: Budget) { return data.transactions.filter(t => t.type === 'expense' && t.category === budget.category && t.date.startsWith(budget.month)).reduce((sum, t) => sum + t.amount, 0); }
export function budgetStatus(spent: number, limit: number) { return spent > limit ? 'over' : spent >= limit * .8 ? 'near' : 'healthy'; }
export function demoData(month: string): FinanceData {
  const data = emptyData();
  data.profile = { ...data.profile, name: 'Alex Morgan', startingBalance: 8450, monthlyPreference: 2400 };
  const entries: Array<[string, number, Transaction['type'], Transaction['category'], number, Transaction['method']]> = [
    ['Monthly salary', 5200, 'income', 'Salary', 1, 'Bank transfer'], ['Apartment rent', 1450, 'expense', 'Housing', 2, 'Bank transfer'], ['Whole Foods Market', 86.42, 'expense', 'Food & dining', 3, 'Debit card'], ['Freelance project', 850, 'income', 'Freelance', 5, 'Bank transfer'], ['Spotify Premium', 10.99, 'expense', 'Entertainment', 5, 'Credit card'], ['Morning coffee', 5.5, 'expense', 'Food & dining', 6, 'Debit card'], ['Nike Store', 129, 'expense', 'Shopping', 6, 'Credit card'], ['Uber ride', 18.5, 'expense', 'Transport', 7, 'Debit card'], ['Dinner with friends', 64, 'expense', 'Food & dining', 8, 'Debit card'], ['Grocery shopping', 72.85, 'expense', 'Food & dining', 10, 'Debit card'], ['Train pass', 65, 'expense', 'Transport', 12, 'Debit card'], ['Movie night', 24, 'expense', 'Entertainment', 14, 'Debit card'], ['Pharmacy', 32, 'expense', 'Health', 17, 'Debit card'], ['Weekend brunch', 38, 'expense', 'Food & dining', 21, 'Debit card'], ['Bookshop', 28, 'expense', 'Shopping', 24, 'Debit card']
  ];
  data.transactions = entries.map(([description, amount, type, category, day, method], i) => ({ id: `sample-t-${i}`, description, amount, type, category, date: `${month}-${String(day).padStart(2, '0')}`, method }));
  data.budgets = ([['Food & dining', 500], ['Shopping', 300], ['Transport', 200], ['Entertainment', 150], ['Housing', 1500]] as const).map(([category, amount], i) => ({ id: `sample-b-${i}`, category, amount, month }));
  data.goals = [{ id: 'sample-g-1', name: 'Summer in Italy', target: 4000, saved: 2450, date: `${Number(month.slice(0, 4)) + 1}-06-01` }, { id: 'sample-g-2', name: 'Emergency fund', target: 10000, saved: 6200, date: `${Number(month.slice(0, 4)) + 1}-12-31` }];
  data.notes[`${month}-08`] = 'Dinner with friends — a lovely evening.';
  return data;
}
