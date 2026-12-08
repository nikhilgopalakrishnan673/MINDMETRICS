// Who is logged in, and the actions that change that (log in, register, log out, edit profile).
// Any component can use it with:  const { profile, logIn } = useProfile();
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { onSessionEnded } from "../api/client.js";
import * as api from "../api/endpoints.js";

const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(null); // the logged-in user, or null
  const [loading, setLoading] = useState(true); // true until the first answer arrives
  const [error, setError] = useState(null); // set when the server can't be reached

  // Goes up each time we log in or out. A slow "who am I" answer that started before
  // that change is then out of date and gets ignored.
  const accountVersion = useRef(0);

  /** Switches to another account (or to null for logged out). */
  const setAccount = useCallback((user) => {
    accountVersion.current += 1;
    setProfile(user);
    setError(null);
  }, []);

  /** Asks the server who is logged in. */
  const checkAccount = useCallback(async () => {
    const versionAtStart = accountVersion.current;

    try {
      const user = await api.fetchMe();
      if (versionAtStart === accountVersion.current) {
        setProfile(user);
        setError(null);
      }
    } catch (failure) {
      if (versionAtStart === accountVersion.current) {
        setError(failure);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Check when the app opens, and again whenever this tab is returned to: another tab may
  // have logged out or switched account, and this one must not keep showing the old one.
  useEffect(() => {
    checkAccount();
    window.addEventListener("focus", checkAccount);
    return () => window.removeEventListener("focus", checkAccount);
  }, [checkAccount]);

  // If any request finds the login has expired, show the logged-out state.
  useEffect(() => {
    onSessionEnded(() => setAccount(null));
  }, [setAccount]);

  const logIn = useCallback(
    async (details) => {
      const user = await api.login(details);
      setAccount(user);
    },
    [setAccount],
  );

  const register = useCallback(
    async (details) => {
      const user = await api.register(details);
      setAccount(user);
    },
    [setAccount],
  );

  const logOut = useCallback(async () => {
    await api.logout();
    setAccount(null);
  }, [setAccount]);

  const saveProfile = useCallback(
    async (changes) => {
      const user = await api.updateProfile(changes);
      setAccount(user);
    },
    [setAccount],
  );

  // useMemo keeps the same object until something in it changes, to avoid needless redraws.
  const value = useMemo(
    () => ({
      profile,
      loading,
      error: profile ? null : error,
      retry: checkAccount,
      logIn,
      register,
      logOut,
      saveProfile,
    }),
    [profile, loading, error, checkAccount, logIn, register, logOut, saveProfile],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used inside <ProfileProvider>");
  return context;
}
