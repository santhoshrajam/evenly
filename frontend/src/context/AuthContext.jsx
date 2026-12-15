import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Auth, Users, setUnauthorizedHandler, tokenStore } from '../services/api';
import { useSettings } from './SettingsContext';
import { clearDataCache } from '../hooks/useAsync';

const AuthContext = createContext(null);

/* The signed-in user is cached on this device so the app opens instantly; it is refreshed from the server right after. */
const USER_KEY = 'evenly-user';
const cachedUser = () => {
  try { return tokenStore.get() ? JSON.parse(localStorage.getItem(USER_KEY) || 'null') : null; } catch (e) { return null; }
};
const saveUser = (u) => {
  try { if (u) localStorage.setItem(USER_KEY, JSON.stringify(u)); else localStorage.removeItem(USER_KEY); } catch (e) { /* ignore */ }
};

export function AuthProvider({ children }) {
  const { applyServerPrefs } = useSettings();
  const [user, setUser] = useState(cachedUser);
  const [ready, setReady] = useState(() => !!cachedUser());
  const [replayTutorial, setReplayTutorial] = useState(false);
  const [replayTour, setReplayTour] = useState(false);

  const logout = useCallback(() => {
    tokenStore.clear();
    clearDataCache();
    setUser(null);
  }, []);

  useEffect(() => { saveUser(user); }, [user]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!tokenStore.get()) {
      setReady(true);
      return;
    }
    Auth.me()
      .then((r) => {
        setUser(r.user);
        // Keep the light/dark mode already on screen (saved on this device) so the app never flips theme on open
        applyServerPrefs(r.preferences, { keepLocalTheme: true });
      })
      .catch((e) => {
        // Only a rejected session signs the person out; a slow or offline network keeps the cached user
        if (e && e.response && e.response.status === 401) { tokenStore.clear(); setUser(null); }
        else if (!cachedUser()) tokenStore.clear();
      })
      .finally(() => setReady(true));
  }, [logout, applyServerPrefs]);

  /** Called with the payload of /auth/otp/verify, /auth/google or /auth/apple */
  const login = useCallback((payload) => {
    tokenStore.set(payload.token);
    setUser(payload.user);
    applyServerPrefs(payload.preferences, { keepLocalTheme: true });
  }, [applyServerPrefs]);

  const refreshUser = useCallback(async () => {
    const r = await Auth.me();
    setUser(r.user);
    return r.user;
  }, []);

  /** Onboarding: shown to new users until completed/skipped (stored in MongoDB); replayable from Help */
  const finishOnboarding = useCallback(async () => {
    setReplayTutorial(false);
    if (user && !user.onboardingCompleted) {
      setUser((u) => ({ ...u, onboardingCompleted: true }));
      try {
        const r = await Users.onboarding(true);
        setUser(r.user);
      } catch (e) { /* will show again next time if it failed to save */ }
    }
  }, [user]);

  const showOnboarding = !!user && !!user.name && (!user.onboardingCompleted || replayTutorial);

  /** Help tour: guided coach marks on Home, right after onboarding (stored in MongoDB); replayable from Help */
  const showTour = !!user && !!user.name && !showOnboarding && (!user.tourCompleted || replayTour);
  const finishTour = useCallback(async () => {
    setReplayTour(false);
    if (user && !user.tourCompleted) {
      setUser((u) => ({ ...u, tourCompleted: true }));
      try {
        const r = await Users.tour(true);
        setUser(r.user);
      } catch (e) { /* shows again next time if saving failed */ }
    }
  }, [user]);

  const value = useMemo(
    () => ({
      user, setUser, ready, login, logout, refreshUser,
      showOnboarding, finishOnboarding, replayOnboarding: () => setReplayTutorial(true),
      showTour, finishTour, startTour: () => setReplayTour(true),
    }),
    [user, ready, login, logout, refreshUser, showOnboarding, finishOnboarding, showTour, finishTour]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
