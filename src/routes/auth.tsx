import { createFileRoute } from '@tanstack/react-router';
import { AuthPage } from '@/features/spendly/auth-page';
export const Route = createFileRoute('/auth')({ head: () => ({ meta: [{ title: 'Sign in — Spendly' }, { name: 'description', content: 'Create your Spendly profile or sign in to keep your finances saved to your account.' }] }), component: AuthPage });
