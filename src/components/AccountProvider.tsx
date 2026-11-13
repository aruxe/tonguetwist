import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { useRouter } from '@tanstack/react-router';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
import { getMyAccount } from '@/lib/account.functions';

const AccountContext = createContext<{ user: User | null; loading: boolean; displayName: string; signOut: () => Promise<void> }>({ user: null, loading: true, displayName: 'Racer', signOut: async () => {} });
export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const queryClient = useQueryClient();
  const getAccount = useServerFn(getMyAccount);
  const account = useQuery({ queryKey: ['account', user?.id], queryFn: () => getAccount(), enabled: !!user });
  useEffect(() => {
    let active = true;
    let revision = 0;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED', 'PASSWORD_RECOVERY'].includes(event)) return;
      revision++;
      if (event === 'PASSWORD_RECOVERY') sessionStorage.setItem('speakracer-recovery', 'true');
      if (event === 'SIGNED_OUT') sessionStorage.removeItem('speakracer-recovery');
      setUser(session?.user ?? null);
      setLoading(false);
      queueMicrotask(() => {
        void router.invalidate();
        if (event !== 'SIGNED_OUT') void queryClient.invalidateQueries();
      });
    });
    const initialRevision = revision;
    void supabase.auth.getUser().then(({ data }) => { if (active && revision === initialRevision) { setUser(data.user); setLoading(false); } });
    return () => { active = false; subscription.unsubscribe(); };
  }, [router, queryClient]);
  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    await router.navigate({ to: '/auth', replace: true });
  };
  return <AccountContext.Provider value={{ user, loading, displayName: account.data?.profile.display_name ?? 'Racer', signOut }}>{children}</AccountContext.Provider>;
}
export const useAccount = () => useContext(AccountContext);
