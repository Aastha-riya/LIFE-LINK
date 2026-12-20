import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type SignUpResult = { emailConfirmationRequired: boolean };
type AuthContextValue = {
  user: User | null;
  name: string;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, phone: string, password: string) => Promise<SignUpResult>;
  signInSocial: (provider: "google") => Promise<void>;
  signOut: () => Promise<void>;
  updateDisplayName: (name: string) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      if (!data.session?.user) setDisplayName(null);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (_event !== "SIGNED_IN" && _event !== "SIGNED_OUT" && _event !== "USER_UPDATED") return;
      setUser(session?.user ?? null);
      if (!session?.user) setDisplayName(null);
      setLoading(false);
      void router.invalidate();
      if (_event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [router, queryClient]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async (name: string, email: string, phone: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: name, phone },
      },
    });
    if (error) throw error;
    return { emailConfirmationRequired: !data.session };
  }, []);

  const signInSocial = useCallback(async (provider: "google") => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  const name = useMemo(() => {
    if (displayName) return displayName;
    const metadata = user?.user_metadata ?? {};
    const value = metadata["full_name"] ?? metadata["name"];
    return typeof value === "string" && value.trim() ? value.trim() : user?.email ?? "LifeLink member";
  }, [user, displayName]);

  const value = useMemo(() => ({ user, name, loading, signIn, signUp, signInSocial, signOut, updateDisplayName: setDisplayName }), [user, name, loading, signIn, signUp, signInSocial, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}