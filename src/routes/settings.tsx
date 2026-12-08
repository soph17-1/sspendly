import { createFileRoute } from '@tanstack/react-router';
import { SpendlyPage } from '@/features/spendly/app-page';
import { pageHead } from '@/features/spendly/metadata';
export const Route = createFileRoute('/settings')({ head: () => pageHead('Your settings and backups', 'Personalize Spendly and securely export or restore a complete JSON backup of your local finances.'), component: Page });
function Page() { return <SpendlyPage section="Settings"/>; }
