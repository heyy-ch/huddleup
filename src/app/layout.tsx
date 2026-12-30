import type { Metadata } from 'next';
import { Fredoka, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
});

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

export const metadata: Metadata = {
  title: 'HuddleUp — Quick Games with Your Team',
  description:
    'Grab your phone, hop into a room, and play 9 fast mini-games with your coworkers.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${jakarta.variable} ${fredoka.variable}`}>
      <body
        className={`${jakarta.className} bg-human-canvas text-slate-100 min-h-screen antialiased selection:bg-yellow-400 selection:text-slate-950`}
      >
        {children}
      </body>
    </html>
  );
}
