import { createFileRoute } from '@tanstack/react-router';
import { SpendlyPage } from '@/features/spendly/app-page';
import { pageHead } from '@/features/spendly/metadata';
export const Route = createFileRoute('/budgets')({ head: () => pageHead('Monthly budgets', 'Plan monthly category budgets, track progress, and spot spending approaching your limits.'), component: Page });
function Page() { return <SpendlyPage section="Budgets"/>; }
