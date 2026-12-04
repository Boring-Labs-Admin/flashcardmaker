import Link from 'next/link';
import { Check, ArrowRight, Layers, Zap } from 'lucide-react';
import HomePageClient from '@/components/HomePageClient';
import PricingCards from '@/components/PricingCards';
import { CreateArt, StudyArt, GroupsArt, PlanArt } from '@/components/FeatureIllustrations';
import { FREE_AI_CARD_ALLOWANCE } from '@/lib/plans';
import { SUBJECTS, CURRICULA } from '@/lib/subjects';
import { getDecksBySubject, LIBRARY_DECKS } from '@/lib/library';

const CURRICULUM_SUBTITLES: Record<string, string> = {
  'GCSE Flashcards': 'Foundation & Higher essentials',
  'A-Level Flashcards': 'Depth for exams & coursework',
  'AQA Flashcards': 'Mapped to the AQA spec',
};

const decksBySubject = getDecksBySubject();
const deckCountBySubject: Record<string, number> = {};
for (const deck of LIBRARY_DECKS) {
  deckCountBySubject[deck.subject] = (deckCountBySubject[deck.subject] ?? 0) + 1;
}
const totalDeckCount = LIBRARY_DECKS.length;
const LIBRARY_PREVIEW_SUBJECTS = ['Biology', 'Chemistry', 'History'];

const FEATURES = [
  {
    eyebrow: 'Works with your notes',
    heading: 'Drop in your material, get a deck back',
    body: 'Lecture slides saved as PDF, a Word document or a photo of a handout: AI pulls out the key points and writes the cards.',
    points: [
      'PDF, Word, text files and images',
      'Maths and science equations formatted with LaTeX',
      'Edit any card, or type and import your own',
    ],
    art: <CreateArt />,
  },
  {
    eyebrow: 'Study smarter',
    heading: 'See the cards you find hard more often',
    body: 'Save your deck to a free account, rate each answer from 1 to 5, and spaced repetition decides when each card comes back.',
    points: [
      'Confidence-based spaced repetition',
      'Random mode for quick practice',
      'A mastery score for every deck',
    ],
    art: <StudyArt />,
  },
  {
    eyebrow: 'Flashcard Groups',
    heading: 'Bring a whole course together',
    body: 'Combine several decks into one group and follow your progress through each of them.',
    points: [
      'Progress and mastery deck by deck',
      'Study one deck or the whole group',
      'Jump back into recently studied decks',
    ],
    art: <GroupsArt />,
  },
  {
    eyebrow: 'Exam planning',
    heading: 'Keep your exam dates in sight',
    body: 'Your dashboard shows what is coming up and how regularly you have been revising.',
    points: [
      'Exam calendar with your own notes',
      'Daily study streak',
      'Study history for the last 30 days',
    ],
    art: <PlanArt />,
  },
];

export default function HomeContent() {
  return (
    <main>
      {/* Interactive section — NavBar, Header, FlashcardGenerator, Stats, How it works, login modal */}
      <HomePageClient />

      {/* Static content — server-rendered for Google */}
      <div className="container">

        {FEATURES.map((f, i) => (
          <section key={f.eyebrow} className={`hiw-feature${i % 2 === 1 ? ' hiw-feature-flip' : ''}`}>
            <div className="hiw-text">
              <div className="eyebrow">{f.eyebrow}</div>
              <h2>{f.heading}</h2>
              <p>{f.body}</p>
              <ul>
                {f.points.map(point => <li key={point}><Check size={16} strokeWidth={3} /> {point}</li>)}
              </ul>
            </div>
            {f.art}
          </section>
        ))}
        <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
          <Link href="/how-it-works" className="btn-ghost btn-lg">See everything you can do →</Link>
        </div>

        <div className="subject-section" id="subjects" style={{ textAlign: 'center', borderTop: '1px solid var(--line)', paddingTop: '4rem' }}>
          <div className="eyebrow" style={{ justifyContent: 'center' }}>Flashcards by subject</div>
          <h2 className="section-title" style={{ fontSize: '2rem' }}>Pick a subject, drop in your notes</h2>
          <p className="section-subtitle">Tuned for the way each subject is taught — from cell biology to the Cold War.</p>
          <div className="subject-grid subject-grid-4">
            {SUBJECTS.map((s) => {
              const count = deckCountBySubject[s.name.replace(' Flashcards', '')] ?? 0;
              return (
                <Link key={s.href} href={s.href} className="subject-card">
                  <div className="subject-icon"><s.icon size={20} strokeWidth={1.75} /></div>
                  <span>
                    <b>{s.name.replace(' Flashcards', '')}</b>
                    <small>{count > 0 ? `${count} free decks` : 'Generate from notes'}</small>
                  </span>
                </Link>
              );
            })}
            <Link href="/library" className="subject-card">
              <div className="subject-icon"><Layers size={20} strokeWidth={1.75} /></div>
              <span>
                <b>See all</b>
                <small>browse the library</small>
              </span>
            </Link>
          </div>
        </div>

        <div className="subject-section" style={{ textAlign: 'center' }}>
          <div className="eyebrow" style={{ justifyContent: 'center' }}>By exam board</div>
          <h2 className="section-title" style={{ fontSize: '2rem' }}>Revising for a specific qualification?</h2>
          <p className="section-subtitle">Jump to decks framed around what your spec actually asks for.</p>
          <div className="curric-grid">
            {CURRICULA.map((c) => (
              <Link key={c.href} href={c.href} className="curric-card">
                <div>
                  <div className="curric-card-title">{c.name.replace(' Flashcards', '')}</div>
                  <div className="curric-card-sub">{CURRICULUM_SUBTITLES[c.name]}</div>
                </div>
                <div className="curric-arrow"><ArrowRight size={18} strokeWidth={2.5} /></div>
              </Link>
            ))}
          </div>
        </div>

        <div className="subject-section" id="free-flashcards" style={{ textAlign: 'center', borderTop: '1px solid var(--line)', paddingTop: '4rem' }}>
          <div className="eyebrow" style={{ justifyContent: 'center' }}>Free library</div>
          <h2 className="section-title" style={{ fontSize: '2rem' }}>No notes today? Borrow ours.</h2>
          <p className="section-subtitle">{totalDeckCount}+ ready-made decks written for the UK curriculum — browse the first 10 cards of any deck with no account.</p>
          <div className="lib-grid">
            {LIBRARY_PREVIEW_SUBJECTS.map(subject => (
              <div key={subject} className="lib-col">
                <h4>{subject}</h4>
                <ul>
                  {(decksBySubject[subject] ?? []).slice(0, 5).map(deck => (
                    <li key={deck.slug}>
                      <Link href={`/library/${deck.slug}`}>
                        <span className="nm">{deck.title}</span>
                        <span className="ct">{deck.cards.length} cards →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div style={{ marginTop: '2rem' }}>
            <Link href="/library" className="btn-ghost btn-lg">Browse all {totalDeckCount}+ decks →</Link>
          </div>
        </div>

        <div className="subject-section" style={{ textAlign: 'center' }}>
          <div className="eyebrow" style={{ justifyContent: 'center' }}>Pricing</div>
          <h2 className="section-title" style={{ fontSize: '2rem' }}>Start free. Upgrade when you need more.</h2>
          <p className="section-subtitle">Try it without an account. A free account includes {FREE_AI_CARD_ALLOWANCE} AI-generated cards, and Plus makes them unlimited.</p>
          <PricingCards />
        </div>

        <div className="subject-section">
          <div className="final-cta">
            <h2>Your next revision deck is seconds away.</h2>
            <p>Paste your notes or upload a file and start studying. No sign-up needed to try your first one.</p>
            <div className="final-cta-actions">
              <Link href="/#generator" className="btn-cta-light"><Zap size={16} /> Make my flashcards</Link>
              <Link href="/library" className="btn-cta-ghost">Browse the free library</Link>
            </div>
          </div>
        </div>

      </div>
    </main>
  );
}
