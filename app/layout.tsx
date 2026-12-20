import type { Metadata } from 'next';
import { Jost } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

// Same weights and display as the prototype's Google Fonts link. No metric-adjusted fallback face,
// so text shows in system-ui until Jost arrives, as it did before.
const jost = Jost({ weight: ['300', '400', '500'], subsets: ['latin'], display: 'swap', adjustFontFallback: false, variable: '--font-jost' });

export const metadata: Metadata = {
  title: 'Chain of events film',
  other: {
    'claude:search':
      'A cinematic, scroll-driven 3D prototype of an explainer about cause and effect, told through Dune. Scrolling moves time forward and scrolling back reverses it. Hairline threads of time hang in pale desert haze: one thread splits into two that trace the Lorenz attractor for the butterfly effect, then hundreds of futures fan out and pass through a slit in a towering black monolith for the canon event. Letterboxed like a film, with precise readouts.',
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={jost.variable}>
      <body>{children}</body>
    </html>
  );
}
