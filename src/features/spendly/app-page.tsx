import { useState } from 'react';
import { AppShell, PageHeading, type Section } from './ui';
import { Editor, type EditorState } from './editor';
import { Dashboard } from './dashboard';
import { Analytics, Budgets, Goals, Transactions } from './sections';
import { SettingsPage } from './settings';
export function SpendlyPage({ section }: { section: Section }) {
  const [editor, setEditor] = useState<EditorState | null>(null);
  const add = section === 'Dashboard' || section === 'Transactions' ? () => setEditor({ kind: 'transaction' }) : section === 'Budgets' ? () => setEditor({ kind: 'budget' }) : section === 'Savings goals' ? () => setEditor({ kind: 'goal' }) : undefined;
  return <AppShell section={section}><PageHeading section={section} {...(add ? { add } : {})}/>{section === 'Dashboard' ? <Dashboard edit={setEditor}/> : section === 'Transactions' ? <Transactions edit={setEditor}/> : section === 'Budgets' ? <Budgets edit={setEditor}/> : section === 'Analytics' ? <Analytics/> : section === 'Savings goals' ? <Goals edit={setEditor}/> : <SettingsPage edit={setEditor}/>} {editor && <Editor state={editor} onClose={() => setEditor(null)}/>}</AppShell>;
}
