'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Pencil, Zap, Plus, Layers, Trash2 } from 'lucide-react';
import { useDashboard } from '@/lib/dashboard-context';
import { ClassDetail, StudyMode } from '@/lib/types';
import MasteryRing from '@/components/MasteryRing';
import ClassCoverIcon from '@/components/class/ClassCoverIcon';
import StudyModeToggle, { getStoredStudyMode } from '@/components/class/StudyModeToggle';
import DeckProgressRow from '@/components/class/DeckProgressRow';
import MakeFlashcardsModal from '@/components/class/MakeFlashcardsModal';
import CreateDeckModal from '@/components/class/CreateDeckModal';
import AddDecksToSetModal from '@/components/class/AddDecksToSetModal';

export default function GroupPage() {
  const params = useParams();
  const router = useRouter();
  const classId = params.id as string;
  const { handleClassRemoved, handleDeckUpdate, refetchClasses } = useDashboard();

  const [detail, setDetail] = useState<ClassDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [studyMode, setStudyMode] = useState<StudyMode>('progressive');
  const [showMakeFlashcards, setShowMakeFlashcards] = useState(false);
  const [showCreateDeck, setShowCreateDeck] = useState(false);
  const [showAddDecks, setShowAddDecks] = useState(false);

  const loadDetail = useCallback(() => {
    setLoading(true);
    fetch(`/api/classes/${classId}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setError(data.error); return; }
        setDetail(data);
        setTitleDraft(data.class.title);
      })
      .catch(() => setError('Failed to load group.'))
      .finally(() => setLoading(false));
  }, [classId]);

  useEffect(() => {
    loadDetail();
    setStudyMode(getStoredStudyMode(classId));
  }, [classId, loadDetail]);

  const saveTitle = async () => {
    setIsEditingTitle(false);
    if (!detail || !titleDraft.trim() || titleDraft.trim() === detail.class.title) return;
    const res = await fetch(`/api/classes/${classId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: titleDraft.trim() }),
    });
    if (res.ok) {
      loadDetail();
      refetchClasses();
    }
  };

  const handleStudyAll = () => {
    router.push(`/dashboard/classes/${classId}/study?mode=${studyMode}`);
  };

  const handleStudyDeck = (deckId: string) => {
    router.push(`/dashboard/study?deckId=${deckId}`);
  };

  const handleRemoveDeck = async (deckId: string) => {
    await handleDeckUpdate(deckId, { classId: null });
    loadDetail();
    refetchClasses();
  };

  const handleRemove = async () => {
    const res = await fetch(`/api/classes/${classId}`, { method: 'DELETE' });
    if (res.ok) {
      handleClassRemoved(classId);
      router.push('/dashboard/groups');
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner"><Loader2 size={40} strokeWidth={2} /></div></div>;
  }

  if (error || !detail) {
    return (
      <div className="container">
        <p className="error-message">{error || 'Group not found.'}</p>
        <Link href="/dashboard/groups" className="btn-outline">← Back to Flashcard Groups</Link>
      </div>
    );
  }

  const { class: cls, decks, totalCards, masteryPct } = detail;
  const cardsStudied = decks.reduce((s, d) => s + Math.min(d.cardsStudied, d.cardCount), 0);

  return (
    <div className="container">
      <div className="class-header">
        <ClassCoverIcon coverColor={cls.cover_color} coverEmoji={cls.cover_emoji} size={100} />
        <div className="class-info">
          {isEditingTitle ? (
            <input
              className="class-title-input"
              value={titleDraft}
              onChange={e => setTitleDraft(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={e => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') { setTitleDraft(cls.title); setIsEditingTitle(false); } }}
              autoFocus
            />
          ) : (
            <h1 className="class-title">
              {cls.title}
              <button className="class-title-edit" onClick={() => setIsEditingTitle(true)} aria-label="Rename group"><Pencil size={16} /></button>
            </h1>
          )}
          <div className="class-attribution">
            Cards studied: <b>{cardsStudied} of {totalCards}</b>
          </div>
          <div className="class-actions">
            <button className="btn deck-study-btn" onClick={handleStudyAll} disabled={totalCards === 0}>
              <Zap size={15} /> Study
            </button>
            <button className="btn-outline" onClick={() => setConfirmRemove(true)}>
              <Trash2 size={15} /> Delete group
            </button>
          </div>
        </div>
        <MasteryRing pct={masteryPct} size={100} strokeWidth={8} showLabel />
      </div>

      {confirmRemove && (
        <div className="class-more-confirm-overlay" onClick={() => setConfirmRemove(false)}>
          <div className="class-more-confirm" onClick={e => e.stopPropagation()}>
            <p>Delete this group? Your decks are kept, they just won&apos;t be grouped any more.</p>
            <div className="class-more-confirm-actions">
              <button className="btn-outline" onClick={() => setConfirmRemove(false)}>Cancel</button>
              <button className="btn" onClick={() => { setConfirmRemove(false); handleRemove(); }}>Delete group</button>
            </div>
          </div>
        </div>
      )}

      <>
          <div className="decks-toolbar">
            <StudyModeToggle classId={classId} mode={studyMode} onChange={setStudyMode} />
            <span className="decks-toolbar-hint">Progressive uses spaced repetition. Random shuffles cards.</span>
            <button className="btn-outline" style={{ marginLeft: 'auto' }} onClick={() => setShowAddDecks(true)}><Plus size={15} /> Add decks</button>
          </div>

          {decks.length === 0 ? (
            <div className="dashboard-empty">
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', color: 'var(--cobalt-blue)', opacity: 0.5 }}><Layers size={64} strokeWidth={1.5} /></div>
              <h2 style={{ marginBottom: '0.5rem' }}>No decks in this group yet</h2>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="btn" onClick={() => setShowMakeFlashcards(true)}><Plus size={15} /> Create a deck</button>
                <button className="btn-outline" onClick={() => setShowAddDecks(true)}>Add existing decks</button>
              </div>
            </div>
          ) : (
            <div className="deck-progress-list">
              {decks.map(deck => (
                <DeckProgressRow
                  key={deck.id}
                  deck={deck}
                  onStudy={() => handleStudyDeck(deck.id)}
                  onRemove={() => handleRemoveDeck(deck.id)}
                />
              ))}
              <button className="deck-progress-add" onClick={() => setShowMakeFlashcards(true)}>
                <Plus size={16} /> Create New Deck
              </button>
            </div>
          )}
      </>

      {showMakeFlashcards && (
        <MakeFlashcardsModal
          classId={classId}
          onTypeManually={() => setShowCreateDeck(true)}
          onClose={() => setShowMakeFlashcards(false)}
        />
      )}

      {showAddDecks && (
        <AddDecksToSetModal
          classId={classId}
          onDone={() => { setShowAddDecks(false); loadDetail(); refetchClasses(); }}
          onClose={() => setShowAddDecks(false)}
        />
      )}

      {showCreateDeck && (
        <CreateDeckModal
          classId={classId}
          onCreated={() => { setShowCreateDeck(false); loadDetail(); refetchClasses(); }}
          onCancel={() => setShowCreateDeck(false)}
        />
      )}
    </div>
  );
}
