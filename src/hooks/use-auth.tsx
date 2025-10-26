import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User, Session } from '@supabase/supabase-js';
import { Loader2 } from 'lucide-react';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          // Check if user is an admin
          const { data: adminData, error: adminError } = await supabase
            .from('admin_users')
            .select('is_active')
            .eq('user_id', session.user.id)
            .single();

          setIsAdmin(!!adminData?.is_active);
        } else {
          setIsAdmin(false);
        }
        setIsLoading(false);
      }
    );

    // Fetch initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Check admin status on initial load if session is already present
  useEffect(() => {
    if (user && isLoading) {
      const checkAdmin = async () => {
        const { data: adminData } = await supabase
          .from('admin_users')
          .select('is_active')
          .eq('user_id', user.id)
          .single();
        
        setIsAdmin(!!adminData?.is_active);
        setIsLoading(false);
      };
      checkAdmin();
    }
  }, [user, isLoading]);


  return (
    <AuthContext.Provider value={{ session, user, isLoading, isAdmin }}>
      {isLoading ? (
        <div className="flex justify-center items-center h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};