import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Fintech Wallet',
  description: 'Multi-currency wallet and P2P exchange for Africa'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}