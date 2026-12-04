'use client';

import { useState } from 'react';
import { X, Check } from 'lucide-react';
import { useDashboard } from '@/lib/dashboard-context';
import { ClassRecord } from '@/lib/types';

// One step: name the group and (optionally) tick the decks that belong in it.
// A group is a row in `classes`; a deck belongs to at most one, via decks.class_id.
export default function CreateGroupModal({
  onCreated,
  onCancel,
}: {
  onCreated: (group: ClassRecord) => void;
  onCancel: () => void;
}) {
  const { decks, classes, handleDeckUpdate, refetchClasses } = useDashboard();
  const [title, setTitle] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggle = (id: string) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleCreate = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to create group.'); setSaving(false); return; }
      await Promise.all(selected.map(id => handleDeckUpdate(id, { classId: data.class.id })));
      await refetchClasses();
      onCreated(data.class);
    } catch {
      setError('Failed to create group. Please try again.');
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay active" onClick={onCancel}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <button className="modal-x" onClick={onCancel} aria-label="Close"><X size={18} /></button>
        <div className="modal-title">New group</div>

        <label className="modal-field-label">Group name</label>
        <input
          className="deck-name-input"
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCreate()}
          placeholder="e.g. A-Level Physics"
          maxLength={80}
          disabled={saving}
          autoFocus
        />

        {decks.length > 0 && (
          <>
            <label className="modal-field-label">Decks to include (optional)</label>
            <div className="add-decks-list">
              {decks.map(deck => {
                const on = selected.includes(deck.id);
                const from = classes.find(c => c.id === deck.class_id)?.title;
                return (
                  <button key={deck.id} className={`add-decks-item${on ? ' selected' : ''}`} onClick={() => toggle(deck.id)} disabled={saving}>
                    <span className="add-decks-check">{on && <Check size={13} strokeWidth={3} />}</span>
                    <span className="add-decks-info">
                      <b>{deck.title}</b>
                      <span>
                        {deck.flashcards.length} card{deck.flashcards.length === 1 ? '' : 's'}
                        {from && ` · moves from "${from}"`}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {error && <div className="modal-error">{error}</div>}

        <button className="modal-btn" onClick={handleCreate} disabled={saving || !title.trim()}>
          {saving ? 'Creating…' : 'Create group'}
        </button>
        <button className="modal-close" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
