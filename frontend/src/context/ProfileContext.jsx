// The signed-in trader: their name and email, and the actions that change the session.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import { onSessionEnded } from "../api/client.js";
import * as api from "../api/endpoints.js";
import { ME_KEY } from "../api/queryClient.js";

const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const queryClient = useQueryClient();
  // Rechecked whenever the tab regains focus: another tab may have logged out or switched account,
  // and this one must not keep showing the old account while saving into the new one.
  const { data: profile = null, isPending, error, refetch } = useQuery({
    queryKey: ME_KEY,
    queryFn: api.fetchMe,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
  });

  /** Switches account, dropping everything cached for the previous one. */
  const setAccount = useCallback(
    (user) => {
      queryClient.setQueryData(ME_KEY, user);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_KEY[0] });
    },
    [queryClient],
  );

  useEffect(() => {
    onSessionEnded(() => {
      if (queryClient.getQueryData(ME_KEY)) setAccount(null);
    });
  }, [queryClient, setAccount]);

  const logIn = useCallback(async (details) => setAccount(await api.login(details)), [setAccount]);
  const register = useCallback(async (details) => setAccount(await api.register(details)), [setAccount]);
  const logOut = useCallback(async () => {
    await api.logout();
    setAccount(null);
  }, [setAccount]);
  const saveProfile = useCallback(
    async (details) => queryClient.setQueryData(ME_KEY, await api.updateProfile(details)),
    [queryClient],
  );

  const value = useMemo(
    () => ({ profile, loading: isPending, error: profile ? null : error, retry: refetch, logIn, register, logOut, saveProfile }),
    [profile, isPending, error, refetch, logIn, register, logOut, saveProfile],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used inside <ProfileProvider>");
  return context;
}
