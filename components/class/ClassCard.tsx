'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Trash2 } from 'lucide-react';
import { ClassSummary } from '@/lib/types';
import { useDashboard } from '@/lib/dashboard-context';
import ClassCoverIcon from './ClassCoverIcon';
import DeleteGroupConfirm from './DeleteGroupConfirm';
import { getMasteryColour } from './DeckProgressRow';

export default function ClassCard({ cls }: { cls: ClassSummary }) {
  const router = useRouter();
  const { refetchClasses, handleClassRemoved } = useDashboard();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(cls.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const open = () => router.push(`/dashboard/classes/${cls.id}`);

  const saveTitle = async () => {
    setIsEditing(false);
    const title = draft.trim();
    if (!title || title === cls.title) return;
    setError('');
    const res = await fetch(`/api/classes/${cls.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (res.ok) await refetchClasses();
    else setError('Could not rename the group. Please try again.');
  };

  const handleDelete = async () => {
    setConfirmDelete(false);
    setError('');
    const res = await fetch(`/api/classes/${cls.id}`, { method: 'DELETE' });
    if (res.ok) handleClassRemoved(cls.id);
    else setError('Could not delete the group. Please try again.');
  };

  const progress = (
    <>
      <span className="class-card-meta">{cls.deckCount} deck{cls.deckCount === 1 ? '' : 's'} · {Math.min(cls.cardsStudied, cls.totalCards)} of {cls.totalCards} cards studied</span>
      <span className="class-card-track">
        <span className="class-card-fill" style={{ width: `${Math.min(100, cls.masteryPct)}%`, background: getMasteryColour(cls.masteryPct) }} />
      </span>
      <span className="class-card-meta">{Math.round(cls.masteryPct)}% mastery</span>
      {error && <span className="class-card-error">{error}</span>}
    </>
  );

  return (
    <div className="class-card">
      <div className="class-card-actions">
        <button
          className="deck-action-btn"
          onClick={() => { setDraft(cls.title); setIsEditing(true); }}
          title="Rename group"
          aria-label={`Rename ${cls.title}`}
        ><Pencil size={15} /></button>
        <button
          className="group-delete-icon"
          onClick={() => setConfirmDelete(true)}
          title="Delete group"
          aria-label={`Delete ${cls.title}`}
        ><Trash2 size={15} /></button>
      </div>

      <ClassCoverIcon coverColor={cls.cover_color} coverEmoji={cls.cover_emoji} size={48} />

      {isEditing ? (
        <div className="class-card-body">
          <input
            className="class-card-input"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={e => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') setIsEditing(false); }}
            maxLength={80}
            autoFocus
          />
          {progress}
        </div>
      ) : (
        <button className="class-card-body class-card-open" onClick={open}>
          <span className="class-card-title">{cls.title}</span>
          {progress}
        </button>
      )}

      {confirmDelete && (
        <DeleteGroupConfirm title={cls.title} onConfirm={handleDelete} onCancel={() => setConfirmDelete(false)} />
      )}
    </div>
  );
}
