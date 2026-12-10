import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, authFetch, logOut, signInWithGoogle } from '@/lib/firebase';
import type {
  Address,
  AppRole,
  OrderRecord,
  Product,
  QuotationItem,
  SellerOrderRecord,
  UserProfile,
  VerificationRequestItem,
} from '@/types/domain';

interface WorkspaceData {
  addresses: Address[];
  buyerOrders: OrderRecord[];
  incomingSellerOrders: SellerOrderRecord[];
  myProducts: Product[];
  verificationRequests: VerificationRequestItem[];
  quotations: QuotationItem[];
  notifications: { id: string; title: string; body: string; category: string; createdAt: string }[];
  refunds: { id: string; orderNumber: string; amountPaise: number; reason: string; status: string; createdAt: string }[];
}

const EMPTY_WORKSPACE: WorkspaceData = {
  addresses: [],
  buyerOrders: [],
  incomingSellerOrders: [],
  myProducts: [],
  verificationRequests: [],
  quotations: [],
  notifications: [],
  refunds: [],
};

interface AuthContextValue {
  user: UserProfile | null;
  workspace: WorkspaceData;
  loading: boolean;
  signInGoogle: () => Promise<{ error?: string }>;
  switchRole: (role: Exclude<AppRole, 'admin'>, locationLabel?: string, phone?: string) => Promise<{ error?: string }>;
  refreshWorkspace: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceData>(EMPTY_WORKSPACE);
  const [loading, setLoading] = useState(true);

  const refreshWorkspace = useCallback(async () => {
    if (!auth.currentUser) {
      setUser(null);
      setWorkspace(EMPTY_WORKSPACE);
      return;
    }
    try {
      const resp = await authFetch('/api/me');
      if (!resp.ok) {
        setUser(null);
        setWorkspace(EMPTY_WORKSPACE);
        return;
      }
      const data = (await resp.json()) as {
        user: UserProfile;
        addresses: Address[];
        buyerOrders: OrderRecord[];
        incomingSellerOrders: SellerOrderRecord[];
        myProducts: Product[];
        verificationRequests: VerificationRequestItem[];
        quotations: QuotationItem[];
        notifications: WorkspaceData['notifications'];
        refunds: WorkspaceData['refunds'];
      };
      setUser(data.user);
      setWorkspace({
        addresses: data.addresses ?? [],
        buyerOrders: data.buyerOrders ?? [],
        incomingSellerOrders: data.incomingSellerOrders ?? [],
        myProducts: data.myProducts ?? [],
        verificationRequests: data.verificationRequests ?? [],
        quotations: data.quotations ?? [],
        notifications: data.notifications ?? [],
        refunds: data.refunds ?? [],
      });
    } catch {
      setUser(null);
      setWorkspace(EMPTY_WORKSPACE);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setWorkspace(EMPTY_WORKSPACE);
        setLoading(false);
        return;
      }
      await refreshWorkspace();
      setLoading(false);
    });
    return () => unsub();
  }, [refreshWorkspace]);

  const signInGoogle = async () => {
    try {
      await signInWithGoogle();
      await refreshWorkspace();
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Sign-in cancelled or failed.' };
    }
  };

  const switchRole = async (
    role: Exclude<AppRole, 'admin'>,
    locationLabel?: string,
    phone?: string,
  ) => {
    try {
      const resp = await authFetch('/api/me/role', {
        method: 'POST',
        body: JSON.stringify({ role, locationLabel, phone }),
      });
      const json = (await resp.json()) as { error?: string; user?: UserProfile };
      if (!resp.ok) return { error: json.error ?? 'Could not switch role.' };
      if (json.user) setUser(json.user);
      await refreshWorkspace();
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Network error.' };
    }
  };

  const signOut = async () => {
    await logOut();
    setUser(null);
    setWorkspace(EMPTY_WORKSPACE);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        workspace,
        loading,
        signInGoogle,
        switchRole,
        refreshWorkspace,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
