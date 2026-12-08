import { createFileRoute } from '@tanstack/react-router';
import { SpendlyPage } from '@/features/spendly/app-page';
import { pageHead } from '@/features/spendly/metadata';
export const Route = createFileRoute('/analytics')({ head: () => pageHead('Financial analytics', 'Explore cash-flow trends, spending categories, savings rates, and thoughtful financial insights.'), component: Page });
function Page() { return <SpendlyPage section="Analytics"/>; }
