'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, FolderOpen, Plus } from 'lucide-react';
import { useDashboard } from '@/lib/dashboard-context';
import ClassCard from '@/components/class/ClassCard';
import CreateGroupModal from '@/components/class/CreateGroupModal';

export default function FlashcardGroupsPage() {
  const router = useRouter();
  const { classes, classesFetching, refetchClasses } = useDashboard();
  const [showCreate, setShowCreate] = useState(false);

  // Progress may have changed since the dashboard first loaded (studying, moving decks).
  useEffect(() => { refetchClasses(); }, [refetchClasses]);

  return (
    <div className="container">
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="dashboard-page-title">Flashcard Groups</h1>
        <p className="dashboard-page-subtitle">Keep related decks together and see how far you&apos;ve got with each one.</p>
      </div>

      {classesFetching ? (
        <div className="loading">
          <div className="spinner"><Loader2 size={40} strokeWidth={2} /></div>
        </div>
      ) : classes.length === 0 ? (
        <div className="dashboard-empty">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', color: 'var(--cobalt-blue)', opacity: 0.5 }}><FolderOpen size={64} strokeWidth={1.5} /></div>
          <h2 style={{ marginBottom: '0.5rem' }}>No groups yet</h2>
          <p style={{ opacity: 0.7, marginBottom: '1rem' }}>A group combines several decks, for example one for each topic of an exam.</p>
          <button className="btn-outline" onClick={() => setShowCreate(true)}><Plus size={15} /> New Group</button>
        </div>
      ) : (
        <section>
          <div className="section-row-header">
            <h2 className="section-row-title">{classes.length} group{classes.length === 1 ? '' : 's'}</h2>
            <button className="btn-outline" onClick={() => setShowCreate(true)}><Plus size={15} /> New Group</button>
          </div>
          <div className="class-grid">
            {classes.map(cls => <ClassCard key={cls.id} cls={cls} />)}
          </div>
        </section>
      )}

      {showCreate && (
        <CreateGroupModal
          onCreated={(group) => { setShowCreate(false); router.push(`/dashboard/classes/${group.id}`); }}
          onCancel={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}
