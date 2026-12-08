import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Pie, PieChart, Cell } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useFinance } from './store';
import { money, shiftMonth, totals } from './model';
export function CashFlowChart({ trends = false }: { trends?: boolean }) {
  const { data, month } = useFinance();
  const transactions = data.transactions.filter(t => t.date.startsWith(month));
  const days = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  let income = 0, expenses = 0;
  const points = trends ? Array.from({ length: 6 }, (_, i) => { const m = shiftMonth(month, i - 5); const total = totals(data, m); return { label: new Date(`${m}-15T12:00:00`).toLocaleDateString('en-US', { month: 'short' }), Income: total.income, Expenses: total.expenses }; }) : Array.from({ length: days }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`;
    for (const t of transactions.filter(t => t.date === date)) { if (t.type === 'income') income += t.amount; else expenses += t.amount; }
    return { label: `${i + 1}`, Income: income, Expenses: expenses };
  });
  const hasData = trends ? points.some(p => p.Income || p.Expenses) : transactions.length > 0;
  if (!hasData) return <div className="chart-empty"><span className="empty-icon"><TrendingUp /></span><span>Your next chapter starts here.</span><span className="text-[10px]">No income or expenses for this period</span></div>;
  return <div className="cash-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={points} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}><defs><linearGradient id={trends ? 'income-trend' : 'income-fill'} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-income)" stopOpacity={.16}/><stop offset="100%" stopColor="var(--chart-income)" stopOpacity={.01}/></linearGradient></defs><CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 4"/><XAxis dataKey="label" axisLine={false} tickLine={false} minTickGap={24} tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} dy={8}/><YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} tickFormatter={v => Math.abs(Number(v)) >= 1000 ? `${Number(v) / 1000}k` : `${v}`} width={45}/><Tooltip content={({ active, payload, label }) => active && payload?.length ? <div className="chart-tooltip"><strong>{trends ? label : `Day ${label}`}</strong>{payload.map(p => <p key={String(p.dataKey)} className="mt-2">{p.name}: {money(Number(p.value), data.profile.currency)}</p>)}</div> : null}/><Area type="monotone" dataKey="Income" stroke="var(--chart-income)" strokeWidth={2.5} fill={`url(#${trends ? 'income-trend' : 'income-fill'})`} activeDot={{ r: 4 }} isAnimationActive={false}/><Area type="monotone" dataKey="Expenses" stroke="var(--chart-expense)" strokeWidth={2.5} fill="transparent" activeDot={{ r: 4 }} isAnimationActive={false}/></AreaChart></ResponsiveContainer></div>;
}
export function ChartLegend() { return <div className="chart-legend"><span className="legend-item"><i className="legend-dot" />Income</span><span className="legend-item"><i className="legend-dot expense" />Expenses</span></div>; }
export function SpendingBreakdown() {
  const { data, month } = useFinance();
  const expenses = data.transactions.filter(t => t.type === 'expense' && t.date.startsWith(month));
  const grouped = Array.from(new Set(expenses.map(t => t.category))).map(category => ({ name: category, value: expenses.filter(t => t.category === category).reduce((s, t) => s + t.amount, 0) })).sort((a, b) => b.value - a.value);
  const total = grouped.reduce((s, p) => s + p.value, 0);
  const colors = ['var(--chart-income)', 'var(--chart-expense)', 'var(--chart-third)', 'var(--chart-fourth)', 'var(--chart-fifth)'];
  if (!total) return <div className="chart-empty"><span>No spending to break down yet.</span></div>;
  return <><div className="donut-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={grouped} dataKey="value" nameKey="name" innerRadius={73} outerRadius={94} paddingAngle={3} stroke="var(--card)" isAnimationActive={false}>{grouped.map((item, i) => <Cell key={item.name} fill={colors[i % colors.length]}/>)}</Pie><Tooltip formatter={v => money(Number(v), data.profile.currency)} contentStyle={{ background: 'var(--card)', borderColor: 'var(--border)', color: 'var(--foreground)', borderRadius: 6 }}/></PieChart></ResponsiveContainer><div className="donut-total"><strong>{money(total, data.profile.currency)}</strong><span>Total spending</span></div></div><div className="category-list">{grouped.map((item, i) => <div className="category-list-item" key={item.name}><span className="flex items-center gap-2"><svg width="8" height="8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill={colors[i % colors.length]} /></svg>{item.name}</span><span className="text-muted-foreground">{(item.value / total * 100).toFixed(1)}%</span></div>)}</div></>;
}
