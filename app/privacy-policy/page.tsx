import type { Metadata } from 'next';
import NavBar from '@/components/NavBar';

export const metadata: Metadata = {
  title: 'Privacy Policy — Flashcard Maker',
  robots: { index: true, follow: true },
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <NavBar />
      <main style={{ maxWidth: '800px', margin: '0 auto', padding: '3rem 1.5rem', fontFamily: 'sans-serif', lineHeight: 1.7, color: '#1a1a2e' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>Privacy Policy</h1>
      <p style={{ opacity: 0.5, fontSize: '0.9rem', marginBottom: '2.5rem' }}>Last updated: December 2026</p>

      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem' }}>1. Who We Are</h2>
        <p>Flashcard Maker (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;) is operated by Boring Labs and runs the website at flashcardmaker.co.uk. This policy explains what personal data we collect, how we use it, who we share it with, and your rights under UK GDPR.</p>
      </section>
      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem' }}>2. Data We Collect</h2>
        <ul style={{ paddingLeft: '1.5rem' }}>
          <li><strong>Account data:</strong> If you sign in with Google, we receive your name and email address. If you create an account with email, we collect your email address, an optional name and a password. Passwords are stored only in hashed form and we cannot read them.</li>
          <li><strong>User content:</strong> Text, documents and files you submit to generate flashcards. They are sent to our AI provider to create your cards and are not kept after processing unless you save the resulting deck.</li>
          <li><strong>Saved decks and study data:</strong> Decks you save, your confidence ratings, study sessions, streaks and exam dates are stored in our database.</li>
          <li><strong>Usage data:</strong> Pages visited, features used, what you click (not the text on screen), device and browser information and the site that referred you, collected by analytics tools. On public pages this happens only if you accept analytics cookies. While you are signed in and using the dashboard it happens unless you switch it off in Settings (see Cookies below). Examples of features recorded are creating, editing and studying decks, playing games, reaching a limit and buying a plan.</li>
          <li><strong>Linking usage to your account:</strong> When you are signed in, PostHog links your dashboard usage to an internal account ID and records whether you are on the free or Plus plan. We do not send it your name or email address as part of that link. If you have also accepted analytics cookies, it can link your earlier visits from the same browser.</li>
          <li><strong>Screen recordings (dashboard only):</strong> While you use the dashboard we may record your session: where you click, scroll and pause, and the layout of the screen. All text on screen is hidden, so we do not see your cards, deck names or anything you type, and we do not record your Settings window. Recordings are deleted after 30 days. We use them to see where people get stuck.</li>
          <li><strong>Technical data:</strong> Your IP address is used to prevent abuse of the free service. We store a one-way hashed version of it alongside usage limits, not the address itself.</li>
          <li><strong>Payment data:</strong> If you buy a paid plan, payment is handled by Stripe. We do not see or store your card details.</li>
        </ul>
      </section>
      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem' }}>3. How We Use Your Data</h2>
        <ul style={{ paddingLeft: '1.5rem' }}>
          <li>To provide and operate the Flashcard Maker service and keep you signed in</li>
          <li>To save and retrieve your flashcard decks and study progress</li>
          <li>To send account emails such as password resets, and, only if you have asked for them, study reminder emails</li>
          <li>To prevent abuse and enforce fair-use limits</li>
          <li>To understand how the product is used and improve it</li>
        </ul>
        <p>We do not sell your personal data.</p>
      </section>
      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem' }}>4. Our Lawful Bases</h2>
        <p>UK GDPR requires a lawful basis for using personal data. Ours are:</p>
        <ul style={{ paddingLeft: '1.5rem' }}>
          <li><strong>Contract:</strong> running your account, creating, saving and studying your decks, account emails and paid plans.</li>
          <li><strong>Legitimate interests:</strong> keeping the service secure and preventing abuse, and understanding how the dashboard is used (activity and recordings with text hidden) so we can fix problems and build new features. You can object at any time using the switch in Settings.</li>
          <li><strong>Consent:</strong> analytics cookies and browser storage on public pages, to understand how the site is used, and study reminder emails (a single email if you stop studying for a couple of weeks). You can withdraw consent at any time: use the unsubscribe link in any email, the switch in Settings, or the cookie settings link. Reminder emails are switched off unless you turn them on.</li>
          <li><strong>Legal obligation:</strong> keeping records the law requires, such as payment records.</li>
        </ul>
      </section>
      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem' }}>5. Third-Party Services</h2>
        <ul style={{ paddingLeft: '1.5rem' }}>
          <li><strong>Supabase</strong> &mdash; authentication and database storage.</li>
          <li><strong>Google</strong> &mdash; Google sign-in, and the Google Gemini AI service, which processes content you submit in order to generate flashcards. Please do not submit sensitive or confidential documents.</li>
          <li><strong>Resend</strong> &mdash; delivers account emails such as password resets, and study reminder emails if you have asked for them.</li>
          <li><strong>Cloudflare Turnstile</strong> &mdash; a bot check on sign-up and sign-in forms. It may read limited information from your browser to tell people from automated scripts.</li>
          <li><strong>Stripe</strong> &mdash; payment processing for paid plans.</li>
          <li><strong>Google Analytics and PostHog</strong> &mdash; product and website analytics. PostHog stores its data on servers in the EU and anonymises IP addresses.</li>
          <li><strong>Vercel</strong> &mdash; hosts the website.</li>
        </ul>
        <p>Some of these providers process data outside the UK, including in the United States. Where they do, we rely on the safeguards UK law allows, such as UK adequacy regulations or approved contract terms. Email us for more information.</p>
      </section>
      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem' }}>6. Cookies</h2>
        <p>We use these types of cookies and similar technologies:</p>
        <ul style={{ paddingLeft: '1.5rem' }}>
          <li><strong>Essential:</strong> keep you signed in and protect forms from bots. These do not need consent.</li>
          <li><strong>Analytics:</strong> Google Analytics and PostHog use cookies and browser storage to help us see how the site is used. They run only if you press Accept on our cookie box.</li>
        </ul>
        <p><strong>Inside the dashboard:</strong> when you are signed in and using the dashboard, our analytics tool runs without storing cookies or anything else on your device. This does not depend on the cookie box. You can switch it off at any time in Settings, under &ldquo;Help improve Flashcard Maker&rdquo;, and we will stop recording your activity.</p>
        <p>If you reject, the site works the same. You can change your choice at any time using &ldquo;Cookie settings&rdquo; at the foot of public pages or in your account settings. Your choice is saved in your browser and we ask again after six months. You can also block or delete cookies in your browser settings, though signing in may stop working.</p>
        <p>We do not currently show adverts. We will update this policy and ask for your consent before using advertising cookies.</p>
      </section>
      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem' }}>7. Data Retention</h2>
        <p>Account data, saved decks and study data are kept until you delete your account, which you can do from your account settings or by contacting us. Analytics records are held separately and are not removed automatically when you delete your account: email us if you want them deleted. We keep analytics records only as long as they are useful for improving the service, and payment records for as long as the law requires.</p>
      </section>
      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem' }}>8. Your Rights</h2>
        <p>Under UK GDPR you have the right to access, correct, delete, restrict or object to our use of your personal data, to receive a copy in a portable format, and to withdraw consent at any time. To exercise these rights, contact us at the address below.</p>
        <p><strong>Your right to object:</strong> you can object at any time to any use we base on legitimate interests, including recording how you use the dashboard. The easiest way is the switch in Settings. You can also email us.</p>
        <p><strong>Complaints:</strong> if you are unhappy with how we have used your data, email us with &ldquo;Data protection complaint&rdquo; in the subject line. We will acknowledge it within 30 days, look into it without undue delay, keep you informed and tell you the outcome. You can also complain to the Information Commissioner&rsquo;s Office (ico.org.uk).</p>
      </section>
      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem' }}>9. Contact</h2>
        <p>For any privacy-related questions, please email: <strong>support@flashcardmaker.co.uk</strong></p>
      </section>
    </main>
    </>
  );
}
