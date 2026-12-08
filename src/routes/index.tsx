import { createFileRoute } from '@tanstack/react-router';
import { SpendlyPage } from '@/features/spendly/app-page';
import { pageHead } from '@/features/spendly/metadata';
export const Route = createFileRoute('/')({ head: () => pageHead('Your money, at a glance', 'A calm overview of your balance, income, expenses, budgets, and daily spending. Your finances stay private on your device.'), component: Index });
function Index() { return <SpendlyPage section="Dashboard"/>; }
