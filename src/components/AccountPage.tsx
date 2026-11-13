import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { SiteFooter } from '@/components/SiteFooter';
export function AccountPage({ title, children }: { title: string; children: ReactNode }) {
  return <div className="flex min-h-screen flex-col bg-background"><main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-8"><header className="mb-8 flex flex-wrap items-center justify-between gap-4"><Link to="/" className="font-display text-2xl font-bold text-primary">SpeakRacer</Link><Button asChild variant="gameOutline"><Link to="/">Back to racing</Link></Button></header><h1 className="mb-6 text-3xl font-bold">{title}</h1>{children}</main><SiteFooter /></div>;
}
export function accountHead(title: string, description: string) {
 return { meta: [{ title: `${title} — SpeakRacer` }, { name: 'description', content: description }, { property: 'og:title', content: `${title} — SpeakRacer` }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] };
}
