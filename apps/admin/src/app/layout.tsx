import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Califnco AquaPure — Admin Panel',
  description: 'Real-time Orders, Dealer Approvals & Service Desk backed by Firebase Firestore',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
