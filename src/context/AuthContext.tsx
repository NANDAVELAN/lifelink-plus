import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { Role, UserProfile } from '../lib/types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: Role | null;
  displayName: string;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  role: null,
  displayName: '',
  loading: true,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let stopProfile = () => {};
    const stopAuth = onAuthStateChanged(auth, (next) => {
      stopProfile();
      setUser(next);
      if (!next) {
        setProfile(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      // Live: right after sign-up the profile document appears a moment after the account.
      stopProfile = onSnapshot(
        doc(db, 'users', next.uid),
        (snap) => {
          setProfile(snap.exists() ? (snap.data() as UserProfile) : null);
          setLoading(false);
        },
        (error) => {
          console.error('Could not load profile:', error);
          setProfile(null);
          setLoading(false);
        },
      );
    });
    return () => {
      stopProfile();
      stopAuth();
    };
  }, []);

  const displayName = profile?.name || user?.displayName || user?.email?.split('@')[0] || '';

  return (
    <AuthContext.Provider value={{ user, profile, role: profile?.role ?? null, displayName, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
