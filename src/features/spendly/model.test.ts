import { describe, expect, it } from 'vitest';
import { backupSchema, budgetSpent, budgetStatus, demoData, emptyData, totals } from './model';

describe('Personal finance rules', () => {
  it('starts new users with no transactions, budgets, goals, notes, or sample name', () => {
    const data = emptyData();
    expect(data.transactions).toEqual([]); expect(data.budgets).toEqual([]); expect(data.goals).toEqual([]); expect(data.notes).toEqual({}); expect(data.profile.name).toBe(''); expect(totals(data, '2026-12').balance).toBe(0);
  });
  it('makes Alex Morgan available only through an explicit sample factory', () => {
    expect(demoData('2026-12').profile.name).toBe('Alex Morgan'); expect(demoData('2026-12').transactions.length).toBe(15); expect(emptyData().profile.name).toBe('');
  });
  it('calculates all-time balance and month-only cash flow consistently', () => {
    const data = emptyData(); data.profile.startingBalance = 100;
    data.transactions = [{ id: '1', description: 'Salary', amount: 1000, type: 'income', category: 'Salary', date: '2026-12-01', method: 'Bank transfer' }, { id: '2', description: 'Groceries', amount: 200, type: 'expense', category: 'Food & dining', date: '2026-12-02', method: 'Debit card' }, { id: '3', description: 'Earlier ride', amount: 50, type: 'expense', category: 'Transport', date: '2026-11-01', method: 'Cash' }];
    expect(totals(data, '2026-12')).toEqual({ income: 1000, expenses: 200, balance: 850, savings: 800, savingsRate: 80 });
  });
  it('counts expenses only in the budget category and month', () => {
    const data = demoData('2026-12'); const budget = data.budgets.find(b => b.category === 'Transport'); if (!budget) throw new Error('Expected Transport sample budget');
    expect(budgetSpent(data, budget)).toBe(83.5); expect(budgetSpent(data, { ...budget, month: '2026-11' })).toBe(0);
  });
  it('warns at 80 percent and identifies spending above the limit', () => {
    expect(budgetStatus(79, 100)).toBe('healthy'); expect(budgetStatus(80, 100)).toBe('near'); expect(budgetStatus(100, 100)).toBe('near'); expect(budgetStatus(101, 100)).toBe('over');
  });
  it('round-trips every kind of financial record and preference in a backup', () => {
    const data = demoData('2026-12'); data.profile.theme = 'dark'; data.profile.currency = 'EUR'; data.profile.reminders = true;
    expect(backupSchema.parse(JSON.parse(JSON.stringify(data)))).toEqual(data);
  });
  it('rejects invalid files and impossible dates instead of replacing records', () => {
    expect(backupSchema.safeParse({ transactions: [] }).success).toBe(false);
    const data = demoData('2026-12'); const first = data.transactions[0]; if (!first) throw new Error('Expected a sample transaction'); first.date = '2026-02-30';
    expect(backupSchema.safeParse(data).success).toBe(false);
  });
  it('rejects negative transaction amounts and duplicate category budgets', () => {
    const data = demoData('2026-12'); const first = data.transactions[0]; if (!first) throw new Error('Expected a sample transaction'); first.amount = -1;
    expect(backupSchema.safeParse(data).success).toBe(false);
    const duplicate = demoData('2026-12'); const budget = duplicate.budgets[0]; if (!budget) throw new Error('Expected a sample budget'); duplicate.budgets.push({ ...budget, id: 'duplicate' });
    expect(backupSchema.safeParse(duplicate).success).toBe(false);
  });
  it('earmarked goal progress does not alter cash flow or balance', () => {
    const data = demoData('2026-12'); const before = totals(data, '2026-12'); const goal = data.goals[0]; if (!goal) throw new Error('Expected sample goal'); goal.saved += 100;
    expect(totals(data, '2026-12')).toEqual(before); expect(goal.saved).toBe(2550);
  });
});
