import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthCtx = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  anonymousMode: boolean;
  refreshAnonymous: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({ session: null, user: null, loading: true, isAdmin: false, anonymousMode: false, refreshAnonymous: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [anonymousMode, setAnonymousMode] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const refreshAnonymous = useCallback(async () => {
    if (!session?.user) { setAnonymousMode(false); return; }
    const { data } = await supabase.from("profiles").select("anonymous_mode").eq("id", session.user.id).maybeSingle();
    setAnonymousMode(!!data?.anonymous_mode);
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session?.user) { setIsAdmin(false); setAnonymousMode(false); return; }
    supabase.from("user_roles").select("role").eq("user_id", session.user.id).eq("role", "admin").maybeSingle()
      .then(({ data }) => setIsAdmin(!!data));
    refreshAnonymous();
  }, [session?.user?.id, refreshAnonymous]);

  return (
    <Ctx.Provider value={{ session, user: session?.user ?? null, loading, isAdmin, anonymousMode, refreshAnonymous }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
