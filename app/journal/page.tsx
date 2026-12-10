import type { Metadata } from 'next';
import FormApp from '../form-app';
import './journal.css';
import '../refinement.css';

export const metadata: Metadata = {
  other: { 'form-app-shell': 'local-v2-journal' },
};

export default function JournalPage() {
  return <FormApp />;
}
