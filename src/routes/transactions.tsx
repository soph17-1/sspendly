import { createFileRoute } from '@tanstack/react-router';
import { SpendlyPage } from '@/features/spendly/app-page';
import { pageHead } from '@/features/spendly/metadata';
export const Route = createFileRoute('/transactions')({ head: () => pageHead('Transactions', 'Organize income and expenses with searchable, filterable transactions and private local storage.'), component: Page });
function Page() { return <SpendlyPage section="Transactions"/>; }
