'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { History } from 'lucide-react';
import { useDashboard } from '@/lib/dashboard-context';

interface RecentDeck {
  id: string;
  title: string;
}

// Sidebar shortcut to the last few decks studied.
export default function RecentlyStudied({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { decks, fetching } = useDashboard();
  const [recent, setRecent] = useState<RecentDeck[]>([]);

  // The sidebar stays mounted between pages, so re-check on every navigation, e.g. after studying.
  useEffect(() => {
    fetch('/api/decks/recent', { cache: 'no-store' })
      .then(r => r.json())
      .then(data => { if (data.decks) setRecent(data.decks); })
      .catch(() => {});
  }, [pathname]);

  // Take names from the dashboard's deck list, so renames and deletions show straight away.
  const items = fetching ? recent : recent.flatMap(r => decks.filter(d => d.id === r.id));

  if (items.length === 0) return null;

  return (
    <div className="sidebar-recent">
      <div className="sidebar-recent-title"><History size={13} /> Recently Studied</div>
      {items.map(deck => (
        <Link
          key={deck.id}
          href={`/dashboard/decks/${deck.id}/edit`}
          className="sidebar-recent-link"
          title={deck.title}
          onClick={onNavigate}
        >
          {deck.title}
        </Link>
      ))}
    </div>
  );
}
