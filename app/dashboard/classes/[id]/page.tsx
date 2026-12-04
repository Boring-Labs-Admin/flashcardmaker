'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Pencil, Zap, Plus, Layers, Trash2, ArrowLeft } from 'lucide-react';
import { useDashboard } from '@/lib/dashboard-context';
import { ClassDetail, StudyMode } from '@/lib/types';
import MasteryRing from '@/components/MasteryRing';
import ClassCoverIcon from '@/components/class/ClassCoverIcon';
import StudyModeToggle, { getStoredStudyMode } from '@/components/class/StudyModeToggle';
import DeckProgressRow from '@/components/class/DeckProgressRow';
import DeleteGroupConfirm from '@/components/class/DeleteGroupConfirm';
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
      <Link href="/dashboard/groups" className="page-back"><ArrowLeft size={15} /> Back to Groups</Link>

      <div className="class-header">
        <ClassCoverIcon coverColor={cls.cover_color} coverEmoji={cls.cover_emoji} size={80} />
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
              <button className="class-title-edit" onClick={() => setIsEditingTitle(true)} title="Rename group" aria-label="Rename group"><Pencil size={18} /></button>
              <button className="group-delete-icon" onClick={() => setConfirmRemove(true)} title="Delete group" aria-label="Delete group"><Trash2 size={18} /></button>
            </h1>
          )}
          <div className="class-attribution">
            Cards studied: <b>{cardsStudied} of {totalCards}</b>
          </div>
        </div>
        <MasteryRing pct={masteryPct} size={100} strokeWidth={8} showLabel />
      </div>

      {confirmRemove && (
        <DeleteGroupConfirm
          title={cls.title}
          onConfirm={() => { setConfirmRemove(false); handleRemove(); }}
          onCancel={() => setConfirmRemove(false)}
        />
      )}

      {decks.length === 0 ? (
        <div className="group-empty">
          <Layers size={56} strokeWidth={1.5} />
          <h2>No decks in this group yet</h2>
          <p>Pick the decks you want to keep together.</p>
          <button className="group-add-btn" onClick={() => setShowAddDecks(true)}><Plus size={20} /> Add Decks</button>
        </div>
      ) : (
        <>
          <div className="group-add-row">
            <button className="group-add-btn" onClick={() => setShowAddDecks(true)}><Plus size={20} /> Add Decks</button>
          </div>

          <div className="decks-toolbar">
            <button className="btn-outline" onClick={handleStudyAll} disabled={totalCards === 0}>
              <Zap size={15} /> Study group
            </button>
            <StudyModeToggle classId={classId} mode={studyMode} onChange={setStudyMode} />
            <span className="decks-toolbar-hint">Progressive uses spaced repetition. Random shuffles cards.</span>
          </div>

          <div className="deck-progress-list">
            {decks.map(deck => (
              <DeckProgressRow
                key={deck.id}
                deck={deck}
                onStudy={() => handleStudyDeck(deck.id)}
                onRemove={() => handleRemoveDeck(deck.id)}
              />
            ))}
          </div>
        </>
      )}

      {showAddDecks && (
        <AddDecksToSetModal
          classId={classId}
          onDone={() => { setShowAddDecks(false); loadDetail(); refetchClasses(); }}
          onClose={() => setShowAddDecks(false)}
        />
      )}

    </div>
  );
}
