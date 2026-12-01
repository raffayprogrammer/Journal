'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, PlusCircle, BarChart3, LineChart, Sparkles, Calendar } from 'lucide-react';

const links = [
  { href: '/', label: 'Home', icon: BarChart3 },
  { href: '/trades/new', label: 'Log Trade', icon: PlusCircle },
  { href: '/trades', label: 'Journal', icon: BookOpen },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/stats', label: 'Stats', icon: LineChart },
  { href: '/insights', label: 'Insights', icon: Sparkles },
  { href: '/whatif', label: 'What-If', icon: Sparkles }
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <nav className="border-b border-border bg-panel/60 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-6xl flex items-center gap-1 overflow-x-auto px-3 py-2">
        <Link href="/" className="font-semibold tracking-tight mr-3">GXT<span className="text-accent">.</span>Journal</Link>
        {links.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link key={href} href={href}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap ${active ? 'bg-[#1a1a1d] text-white' : 'text-muted hover:text-white'}`}>
              <Icon size={14} /> {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
