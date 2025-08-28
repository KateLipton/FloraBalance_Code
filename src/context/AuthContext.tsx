import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

const AuthContext = createContext({
  session: null,
  loading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load session from AsyncStorage on mount
  useEffect(() => {
    const loadSession = async () => {
      const stored = await AsyncStorage.getItem('session');
      if (stored) {
        setSession(JSON.parse(stored));
      }
      setLoading(false);
    };

    loadSession();
  }, []);

  // Listen to Supabase auth changes
  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        AsyncStorage.setItem('session', JSON.stringify(session));
      } else {
        AsyncStorage.removeItem('session');
      }
    });

    return () => listener?.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    await AsyncStorage.removeItem('session');
  };

  return (
    <AuthContext.Provider value={{ session, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
