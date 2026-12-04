import { FileText, Sparkles, ArrowRight, Check } from 'lucide-react';

// Simple stand-in illustrations for the How it works page, drawn in brand colours.
// Swap these for real screenshots when they're ready.

function Frame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="hiw-art" role="img" aria-label={label}>
      {children}
    </div>
  );
}

export function CreateArt() {
  return (
    <Frame label="Illustration: notes turned into flashcards by AI">
      <div className="hiw-doc">
        <FileText size={28} />
        <span className="hiw-line" />
        <span className="hiw-line" />
        <span className="hiw-line hiw-line-short" />
        <span className="hiw-line" />
      </div>
      <div className="hiw-arrow"><Sparkles size={20} /><ArrowRight size={22} /></div>
      <div className="hiw-stack">
        {[0, 1, 2].map(i => (
          <div key={i} className="hiw-mini-card">
            <b>Q</b><span className="hiw-line" />
          </div>
        ))}
      </div>
    </Frame>
  );
}

export function StudyArt() {
  const colours = ['#e91e8c', '#ff6b00', '#ffd600', '#4caf50', '#00bcd4'];
  return (
    <Frame label="Illustration: a flashcard with a confidence rating from 1 to 5">
      <div className="hiw-study-card">
        <span className="hiw-tag">Question</span>
        <p>What makes a contract legally binding?</p>
        <span className="hiw-caption">How well did you know this?</span>
        <div className="hiw-ratings">
          {colours.map((c, i) => <span key={c} style={{ background: c }}>{i + 1}</span>)}
        </div>
      </div>
    </Frame>
  );
}

export function GroupsArt() {
  const decks = [
    { name: 'Contract law', pct: 80 },
    { name: 'Tort', pct: 55 },
    { name: 'Legal system', pct: 25 },
  ];
  return (
    <Frame label="Illustration: a group of decks, each with a progress bar">
      <div className="hiw-panel">
        <div className="hiw-panel-title">SQE1 revision</div>
        {decks.map(d => (
          <div key={d.name} className="hiw-progress">
            <div><span>{d.name}</span><b>{d.pct}%</b></div>
            <span className="hiw-track"><span style={{ width: `${d.pct}%` }} /></span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

export function PlanArt() {
  const bars = [35, 60, 45, 80, 55, 90, 70];
  return (
    <Frame label="Illustration: an exam countdown and a chart of cards studied">
      <div className="hiw-panel">
        <div className="hiw-panel-title">Accounting exam in 21 days</div>
        <div className="hiw-bars">
          {bars.map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}
        </div>
        <span className="hiw-caption">Cards studied this week</span>
      </div>
    </Frame>
  );
}

export function LibraryArt() {
  return (
    <Frame label="Illustration: ready-made decks in the free library">
      <div className="hiw-panel">
        <div className="hiw-panel-title">Free library</div>
        {['GCSE Biology', 'A-Level Chemistry', 'Psychology'].map(name => (
          <div key={name} className="hiw-row">
            <span>{name}</span>
            <span className="hiw-check"><Check size={14} strokeWidth={3} /></span>
          </div>
        ))}
      </div>
    </Frame>
  );
}
