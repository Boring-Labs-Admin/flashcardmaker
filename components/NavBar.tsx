'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Menu, X, ChevronDown, Library } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import FlashboardModal from './FlashboardModal';
import { SUBJECTS, CURRICULA } from '@/lib/subjects';

interface NavBarProps {
  onLoginClick?: () => void;
}

const SUBJECT_LINKS = [...SUBJECTS, { name: 'Science Flashcards', href: '/science-flashcards' }];

const shortName = (name: string) => name.replace(' Flashcards', '');

export default function NavBar({ onLoginClick }: NavBarProps) {
  const { user, signOut } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isFreeOpen, setIsFreeOpen] = useState(false);
  const [isMobileFreeOpen, setIsMobileFreeOpen] = useState(false);
  const freeRef = useRef<HTMLDivElement>(null);

  const handleLoginClick = onLoginClick ?? (() => setIsModalOpen(true));
  const closeMenus = () => { setIsFreeOpen(false); setIsMenuOpen(false); setIsMobileFreeOpen(false); };

  // The Free Flashcards dropdown closes on a click elsewhere or on Escape.
  useEffect(() => {
    if (!isFreeOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (freeRef.current && !freeRef.current.contains(e.target as Node)) setIsFreeOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsFreeOpen(false); };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isFreeOpen]);

  const subjectColumns = (
    <div className="nav-mega-columns">
      <div>
        <div className="nav-mega-title">Subjects</div>
        <div className="nav-mega-list nav-mega-list-two">
          {SUBJECT_LINKS.map(s => (
            <Link key={s.href} href={s.href} onClick={closeMenus}>{shortName(s.name)}</Link>
          ))}
        </div>
      </div>
      <div>
        <div className="nav-mega-title">Courses &amp; exams</div>
        <div className="nav-mega-list">
          {CURRICULA.map(c => (
            <Link key={c.href} href={c.href} onClick={closeMenus}>{shortName(c.name)}</Link>
          ))}
        </div>
      </div>
    </div>
  );

  const libraryLink = (
    <Link href="/library" className="nav-mega-library" onClick={closeMenus}>
      <Library size={16} /> View our full free library →
    </Link>
  );

  return (
    <>
      <nav className="nav-bar">
        <div className="nav-left">
          <Link href="/" className="nav-logo" onClick={closeMenus}>
            Flashcard Maker
          </Link>

          <div className="nav-links">
            <div className="nav-account" ref={freeRef}>
              <button className="nav-link" onClick={() => setIsFreeOpen(o => !o)} aria-expanded={isFreeOpen}>
                Free Flashcards <ChevronDown size={14} className={isFreeOpen ? 'nav-chevron-open' : undefined} />
              </button>
              {/* Links stay in the DOM when closed (display:none) so crawlers still see every subject page. */}
              <div className="nav-mega" style={{ display: isFreeOpen ? 'block' : 'none' }}>
                {libraryLink}
                {subjectColumns}
              </div>
            </div>
            <Link href="/how-it-works" className="nav-link" onClick={closeMenus}>How it works</Link>
            <Link href="/pricing" className="nav-link" onClick={closeMenus}>Pricing</Link>
          </div>
        </div>

        <div className="nav-buttons">
          {user ? (
            <>
              <Link href="/dashboard" className="nav-link">My Dashboard</Link>
              <button className="nav-link" onClick={() => signOut()}>Log out</button>
            </>
          ) : (
            <button className="nav-login-btn" onClick={handleLoginClick}>
              Log in / Sign up
            </button>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="nav-hamburger"
          onClick={() => setIsMenuOpen(o => !o)}
          aria-label="Toggle menu"
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        {/* Mobile dropdown */}
        {isMenuOpen && (
          <div className="nav-menu">
            <button className="nav-link" onClick={() => setIsMobileFreeOpen(o => !o)} aria-expanded={isMobileFreeOpen}>
              Free Flashcards <ChevronDown size={14} className={isMobileFreeOpen ? 'nav-chevron-open' : undefined} />
            </button>
            {isMobileFreeOpen && (
              <div className="nav-mega-mobile">
                {libraryLink}
                {subjectColumns}
              </div>
            )}
            <Link href="/how-it-works" className="nav-link" onClick={closeMenus}>How it works</Link>
            <Link href="/pricing" className="nav-link" onClick={closeMenus}>Pricing</Link>
            {user && <Link href="/dashboard" className="nav-link" onClick={closeMenus}>My Dashboard</Link>}
            <button
              className="nav-login-btn"
              onClick={() => { user ? signOut() : handleLoginClick(); closeMenus(); }}
            >
              {user ? 'Log out' : 'Log in / Sign up'}
            </button>
          </div>
        )}
      </nav>

      {!onLoginClick && (
        <FlashboardModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
      )}
    </>
  );
}
