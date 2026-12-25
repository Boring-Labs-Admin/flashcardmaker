'use client';

import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { User, AuthError } from '@supabase/supabase-js';
import { track, trackSignedIn, trackSignedOut } from '@/lib/analytics';
import { isOptedOut, setAnalyticsAccount, setAnalyticsOptOut } from '@/lib/consent';
import { safeNextPath } from '@/lib/authRedirect';

export interface AuthResult {
  // Human-readable message, or null on success.
  error: string | null;
  // True when sign-up succeeded but no session was issued because the project requires email
  // confirmation — the UI shows "check your email" instead of continuing.
  needsConfirmation?: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: (next?: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, fullName: string, captchaToken?: string | null, reminderEmails?: boolean) => Promise<AuthResult>;
  signInWithEmail: (email: string, password: string, captchaToken?: string | null) => Promise<AuthResult>;
  sendPasswordReset: (email: string, captchaToken?: string | null) => Promise<AuthResult>;
  updatePassword: (newPassword: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  // Whether we may record how this signed-in user uses the dashboard. On unless they switch it off.
  analyticsEnabled: boolean;
  setAnalyticsEnabled: (on: boolean) => Promise<void>;
  // Study reminder emails: true = said yes, false = said no, null = never asked.
  reminderEmails: boolean | null;
  setReminderEmails: (on: boolean) => Promise<void>;
}

const notReady = async (): Promise<AuthResult> => ({ error: 'Authentication is not available right now.' });

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signInWithGoogle: async () => {},
  signUpWithEmail: notReady,
  signInWithEmail: notReady,
  sendPasswordReset: notReady,
  updatePassword: notReady,
  signOut: async () => {},
  analyticsEnabled: true,
  setAnalyticsEnabled: async () => {},
  reminderEmails: null,
  setReminderEmails: async () => {},
});

// Supabase's messages are developer-facing; map the common ones to something a student can act on.
function friendlyAuthError(error: AuthError | { message: string }): string {
  const message = error.message.toLowerCase();
  if (message.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (message.includes('already registered') || message.includes('already been registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (message.includes('captcha')) return 'Please complete the verification check and try again.';
  if (message.includes('rate limit') || message.includes('too many') || message.includes('security purposes')) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (message.includes('password') && (message.includes('at least') || message.includes('weak') || message.includes('short'))) {
    return 'Please choose a stronger password (at least 8 characters).';
  }
  if (message.includes('same password') || message.includes('different from the old')) {
    return 'Your new password must be different from your old one.';
  }
  if (message.includes('invalid email') || message.includes('valid email')) return 'Please enter a valid email address.';
  if (message.includes('not confirmed')) return 'Please confirm your email address first — check your inbox for the link.';
  if (message.includes('network') || message.includes('fetch')) return 'Could not connect. Please check your internet connection.';
  return 'Something went wrong. Please try again.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyticsEnabled, setAnalyticsEnabledState] = useState(true);
  const [reminderEmails, setReminderEmailsState] = useState<boolean | null>(null);
  // Client created once synchronously — always available, no null-window race
  const supabaseRef = useRef(createClientComponentClient());

  useEffect(() => {
    const supabase = supabaseRef.current;
    try {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        setUser(session?.user ?? null);
        setAnalyticsAccount(session?.user ?? null);
        setAnalyticsEnabledState(session?.user ? !isOptedOut(session.user) : true);
        const reminders = session?.user?.user_metadata?.reminder_emails;
        setReminderEmailsState(typeof reminders === 'boolean' ? reminders : null);
        if (event === 'INITIAL_SESSION') {
          setLoading(false);
        }
        // Covers email and Google: sign-ups and logins are each recorded once.
        if ((event === 'INITIAL_SESSION' || event === 'SIGNED_IN') && session?.user) {
          trackSignedIn(session.user);
        } else if (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') {
          trackSignedOut();
        }
      });

      return () => subscription.unsubscribe();
    } catch {
      // Supabase not configured - auth is disabled
      setLoading(false);
      return () => {};
    }
  }, []);

  const callbackUrl = (next?: string) => {
    const safe = safeNextPath(next, window.location.origin);
    return `${window.location.origin}/auth/callback?next=${encodeURIComponent(safe)}`;
  };

  // `next` is only honoured when it is a string — callers sometimes pass this straight to
  // onClick, which would hand us a click event.
  const signInWithGoogle = async (next?: string) => {
    await supabaseRef.current.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl(typeof next === 'string' ? next : undefined),
      },
    });
  };

  const signUpWithEmail = async (email: string, password: string, fullName: string, captchaToken?: string | null, reminders?: boolean): Promise<AuthResult> => {
    try {
      const { data, error } = await supabaseRef.current.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            ...(fullName.trim() ? { full_name: fullName.trim() } : {}),
            ...(typeof reminders === 'boolean' ? { reminder_emails: reminders } : {}),
          },
          emailRedirectTo: callbackUrl(),
          captchaToken: captchaToken ?? undefined,
        },
      });
      if (error) return { error: friendlyAuthError(error) };

      // Supabase returns a user but no session when email confirmation is required.
      if (!data.session) {
        track('signup_pending_confirmation', { method: 'email' });
        return { error: null, needsConfirmation: true };
      }
      return { error: null };
    } catch (err) {
      return { error: friendlyAuthError(err instanceof Error ? err : { message: 'network' }) };
    }
  };

  const signInWithEmail = async (email: string, password: string, captchaToken?: string | null): Promise<AuthResult> => {
    try {
      const { error } = await supabaseRef.current.auth.signInWithPassword({
        email: email.trim(),
        password,
        options: { captchaToken: captchaToken ?? undefined },
      });
      return { error: error ? friendlyAuthError(error) : null };
    } catch (err) {
      return { error: friendlyAuthError(err instanceof Error ? err : { message: 'network' }) };
    }
  };

  const sendPasswordReset = async (email: string, captchaToken?: string | null): Promise<AuthResult> => {
    try {
      const { error } = await supabaseRef.current.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: callbackUrl('/reset-password'),
        captchaToken: captchaToken ?? undefined,
      });
      return { error: error ? friendlyAuthError(error) : null };
    } catch (err) {
      return { error: friendlyAuthError(err instanceof Error ? err : { message: 'network' }) };
    }
  };

  const updatePassword = async (newPassword: string): Promise<AuthResult> => {
    try {
      const { error } = await supabaseRef.current.auth.updateUser({ password: newPassword });
      return { error: error ? friendlyAuthError(error) : null };
    } catch (err) {
      return { error: friendlyAuthError(err instanceof Error ? err : { message: 'network' }) };
    }
  };

  // The setting lives on the account (so it follows them between devices) and is also kept on this
  // device so that switching off takes effect at once and survives a reload.
  const setAnalyticsEnabled = async (on: boolean) => {
    if (!user) return;
    if (!on) {
      setAnalyticsOptOut(user.id, true);
      setAnalyticsEnabledState(false);
    }
    try {
      const { error } = await supabaseRef.current.auth.updateUser({ data: { analytics_off: !on } });
      if (!error) await supabaseRef.current.auth.refreshSession(); // so a reload sees the new value
      if (on && !error) {
        setAnalyticsOptOut(user.id, false);
        setAnalyticsEnabledState(true);
      }
    } catch {
      // Switching off already applied on this device; switching on simply doesn't happen.
    }
  };

  // Saved on the account, so the daily email job can see it. Only ever set by the person themselves.
  const setReminderEmails = async (on: boolean) => {
    if (!user) return;
    const { error } = await supabaseRef.current.auth.updateUser({ data: { reminder_emails: on } });
    if (!error) {
      setReminderEmailsState(on);
      await supabaseRef.current.auth.refreshSession();
    }
  };

  const signOut = async () => {
    await supabaseRef.current.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user, loading, signInWithGoogle, signUpWithEmail, signInWithEmail, sendPasswordReset, updatePassword, signOut,
      analyticsEnabled, setAnalyticsEnabled, reminderEmails, setReminderEmails,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
