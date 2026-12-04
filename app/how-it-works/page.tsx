import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, Zap } from 'lucide-react';
import NavBar from '@/components/NavBar';
import FaqAccordion from '@/components/FaqAccordion';
import { CreateArt, StudyArt, GroupsArt, PlanArt, LibraryArt } from '@/components/FeatureIllustrations';
import { LIBRARY_DECKS } from '@/lib/library';
import { ANONYMOUS_MAX_CARDS, FREE_AI_CARD_ALLOWANCE, MAX_CARDS_PER_DECK } from '@/lib/plans';

const title = 'How It Works | Features of Flashcard Maker';
const description =
  'See how Flashcard Maker works: turn notes and documents into flashcards with AI, study with confidence-based spaced repetition, group decks, track progress and plan for exams.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: 'https://flashcardmaker.co.uk/how-it-works' },
  openGraph: { title, description, url: 'https://flashcardmaker.co.uk/how-it-works', images: ['/opengraph-image'] },
};

const FEATURES = [
  {
    eyebrow: 'Create',
    heading: 'Make a deck from what you already have',
    body: 'Paste your notes or upload a document and AI writes the flashcards for you. Prefer to do it yourself? Type or import your own.',
    points: [
      'PDF, Word, text files and photos of your notes',
      `Choose up to ${MAX_CARDS_PER_DECK} cards per AI deck from your dashboard`,
      'Edit every card, with maths notation supported',
      'Plus: generate a deck from a topic, add images and sound, and improve cards with AI',
    ],
    art: <CreateArt />,
  },
  {
    eyebrow: 'Study',
    heading: 'Spend your time on what you don’t know yet',
    body: 'Rate how well you knew each answer from 1 to 5. Cards you struggled with come back within minutes; cards you know well come back days later.',
    points: [
      'Confidence-based spaced repetition',
      'Random mode to practise every card in any order',
      'A mastery score for each deck that grows as you improve',
    ],
    art: <StudyArt />,
  },
  {
    eyebrow: 'Organise',
    heading: 'Keep each course together',
    body: 'Put related decks into a group, such as one deck per topic of an exam, and see how far you have got with each one.',
    points: [
      'Progress and mastery for every deck in the group',
      'Study one deck or the whole group at once',
      'Recently studied decks are one click away',
    ],
    art: <GroupsArt />,
  },
  {
    eyebrow: 'Stay on track',
    heading: 'Plan around your exam dates',
    body: 'Add your exams to the calendar and keep an eye on how often you are studying.',
    points: [
      'Exam calendar with notes for each date',
      'Daily study streak',
      'Chart of the cards you have studied over the last 30 days',
    ],
    art: <PlanArt />,
  },
  {
    eyebrow: 'Free library',
    heading: 'Start with a ready-made deck',
    body: `Browse ${LIBRARY_DECKS.length} free decks across school and university subjects. No account needed to start studying them.`,
    points: [
      'Save any library deck to your own dashboard',
      'Download your decks to keep or use elsewhere',
    ],
    art: <LibraryArt />,
  },
];

// Illustrative scenarios only. These are not real people or quotes and should never be presented as such.
const SCENARIOS = [
  {
    who: 'Preparing for the SQE',
    text: 'You paste your own notes on a topic such as contract or tort, check the cards against your materials, and keep one group for FLK1 and another for FLK2. A short session each day brings back the rules you keep getting wrong.',
  },
  {
    who: 'Sitting UK accountancy exams',
    text: 'You upload your summary notes for a paper, add your own cards for formulas and definitions, and put the exam date in the calendar. Group progress shows which topics still need work.',
  },
  {
    who: 'Revising for GCSEs or A-Levels',
    text: 'You start with a free library deck, then make your own from class notes. One group per subject keeps everything tidy in the run-up to mock exams.',
  },
  {
    who: 'Studying medicine or nursing',
    text: 'You take a photo of a page of notes, turn it into cards, and review them on the way to placement. Spaced repetition brings terminology back before it fades.',
  },
];

const FAQS = [
  {
    q: 'Do I need an account?',
    a: `No. Without an account you can try the generator on the home page, with decks of up to ${ANONYMOUS_MAX_CARDS} cards. With a free account you can save decks and make them as big as you like: AI writes up to ${MAX_CARDS_PER_DECK} cards at a time from your dashboard, up to ${FREE_AI_CARD_ALLOWANCE} in total, and cards you type or import are unlimited. Plus removes the total limit on AI-generated cards.`,
  },
  {
    q: 'What do I get for free?',
    a: `A free account includes ${FREE_AI_CARD_ALLOWANCE} AI-generated cards in total. Cards you type or import yourself are unlimited, and so is studying them.`,
  },
  {
    q: 'What does Plus add?',
    a: 'Unlimited AI-generated cards, decks generated from a topic, images and sound on cards, AI improvements to your wording, and larger uploads.',
  },
  {
    q: 'Which files can I upload?',
    a: 'PDF, Word documents, plain text files and common image formats. Very large PDF or Word files may need splitting, or you can paste the text instead.',
  },
  {
    q: 'Are the AI-written cards always correct?',
    a: 'Not necessarily. AI can make mistakes, so check your cards against your course materials before relying on them, especially for professional exams. You can edit any card.',
  },
  {
    q: 'Is Flashcard Maker linked to an exam board or professional body?',
    a: 'No. Flashcard Maker is an independent study tool and is not affiliated with or endorsed by any exam board or professional body.',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
};

export default function HowItWorksPage() {
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <NavBar />

      <section className="header" style={{ textAlign: 'center' }}>
        <div className="header-content">
          <div className="pill" style={{ margin: '0 auto 1.25rem' }}><Zap size={13} /> How it works</div>
          <h1 className="header-title">From your notes to knowing them</h1>
          <p className="header-description" style={{ margin: '0 auto' }}>
            Make flashcards in seconds, study them with spaced repetition and see your progress grow.
          </p>
        </div>
      </section>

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

        <div className="subject-section" style={{ textAlign: 'center' }}>
          <div className="eyebrow" style={{ justifyContent: 'center' }}>In practice</div>
          <h2 className="section-title" style={{ fontSize: '2rem' }}>Ways people can use it</h2>
          <p className="hiw-note">These are example scenarios to show how the features fit together, not reviews from real users.</p>
          <div className="hiw-scenarios">
            {SCENARIOS.map(s => (
              <div key={s.who} className="hiw-scenario">
                <h3>{s.who}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="subject-section" style={{ textAlign: 'center' }}>
          <div className="eyebrow" style={{ justifyContent: 'center' }}>Questions</div>
          <h2 className="section-title" style={{ fontSize: '2rem', marginBottom: '2rem' }}>Frequently asked questions</h2>
          <FaqAccordion items={FAQS} />
        </div>

        <div className="subject-section">
          <div className="final-cta">
            <h2>Make your first deck today.</h2>
            <p>Free to start, no card needed.</p>
            <div className="final-cta-actions">
              <Link href="/#generator" className="btn-cta-light"><Zap size={16} /> Make my flashcards</Link>
              <Link href="/pricing" className="btn-cta-ghost">See pricing</Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
