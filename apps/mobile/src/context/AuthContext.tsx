import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import { registerForPushNotificationsAsync } from '../services/notifications';
import type { AppUser, UserRole } from '../types';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
  businessName?: string;
  gstNumber?: string;
  referredBy?: string;
}

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: AppUser | null;
  loading: boolean;
  isApprovedDealer: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
  enterDemoMode: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  profile: null,
  loading: true,
  isApprovedDealer: false,
  signIn: async () => {},
  register: async () => {},
  signOut: async () => {},
  enterDemoMode: () => {},
});

function generateReferralCode(name: string): string {
  const prefix = name.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase() || 'AQUA';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setLoading(false);
      return;
    }

    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!fbUser || !db) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db, 'users', fbUser.uid);
      unsubProfile = onSnapshot(
        userRef,
        (snap) => {
          if (snap.exists()) {
            setProfile(snap.data() as AppUser);
          }
          setLoading(false);
        },
        () => setLoading(false)
      );

      const fcmToken = await registerForPushNotificationsAsync();
      if (fcmToken) {
        updateDoc(userRef, { fcmToken }).catch(() => {});
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!auth || !db) throw new Error('Firebase not configured');
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const snap = await getDoc(doc(db, 'users', cred.user.uid));
    if (snap.exists()) {
      setProfile(snap.data() as AppUser);
    }
  };

  const register = async (input: RegisterInput) => {
    if (!auth || !db) throw new Error('Firebase not configured');
    const cred = await createUserWithEmailAndPassword(
      auth,
      input.email.trim(),
      input.password
    );
    const fcmToken = await registerForPushNotificationsAsync();
    const newUser: AppUser = {
      uid: cred.user.uid,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      role: input.role,
      approvalStatus: input.role === 'Dealer' ? 'pending' : undefined,
      businessName: input.businessName?.trim() || undefined,
      gstNumber: input.gstNumber?.trim() || undefined,
      referralCode: generateReferralCode(input.name),
      referredBy: input.referredBy?.trim() || undefined,
      referralCredits: input.referredBy?.trim() ? 250 : 0,
      fcmToken: fcmToken || undefined,
      createdAt: new Date().toISOString(),
    };

    await setDoc(doc(db, 'users', cred.user.uid), newUser);
    setProfile(newUser);
  };

  const signOut = async () => {
    if (auth && firebaseUser) {
      await firebaseSignOut(auth);
    }
    setProfile(null);
    setFirebaseUser(null);
  };

  const enterDemoMode = (role: UserRole) => {
    setProfile({
      uid: `demo-${role.toLowerCase()}`,
      name: role === 'Dealer' ? 'Chennai Aqua Traders' : 'Vishnu Customer',
      email: role === 'Dealer' ? 'dealer@califnco.com' : 'customer@califnco.com',
      phone: '+919876543210',
      role,
      approvalStatus: role === 'Dealer' ? 'approved' : undefined,
      businessName: role === 'Dealer' ? 'Chennai Aqua Traders' : undefined,
      gstNumber: role === 'Dealer' ? '33AABCU9603R1ZM' : undefined,
      referralCode: 'AQUA-2026',
      referralCredits: 250,
      createdAt: new Date().toISOString(),
    });
  };

  const isApprovedDealer =
    profile?.role === 'Dealer' && profile?.approvalStatus === 'approved';

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        isApprovedDealer,
        signIn,
        register,
        signOut,
        enterDemoMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
