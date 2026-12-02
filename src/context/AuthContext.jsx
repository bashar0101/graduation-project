import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokenStore } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, profileComplete: false, loading: !!tokenStore.get() });

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) {
      setState({ user: null, profileComplete: false, loading: false });
      return;
    }
    try {
      const { data } = await api.get("/me");
      setState({ user: data.user, profileComplete: data.profileComplete, loading: false });
    } catch {
      tokenStore.clear();
      setState({ user: null, profileComplete: false, loading: false });
    }
  }, []);

  useEffect(() => {
    refresh();
    const onExpired = () => setState({ user: null, profileComplete: false, loading: false });
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [refresh]);

  const accept = (data) => {
    tokenStore.set(data.token);
    setState({ user: data.user, profileComplete: data.profileComplete, loading: false });
    return data;
  };

  const value = {
    ...state,
    signIn: async (email, password) => accept((await api.post("/auth/login", { email, password })).data),
    signUp: async (form) => accept((await api.post("/auth/register", form)).data),
    signOut: () => {
      tokenStore.clear();
      setState({ user: null, profileComplete: false, loading: false });
    },
    markProfileComplete: () => setState((s) => ({ ...s, profileComplete: true })),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
