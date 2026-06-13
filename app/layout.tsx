import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Fingerprint Admin',
  description: 'User management + scan browser for the Fingerprint backend.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
