import React, { useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const Index = () => {
  const { user, isLoading, isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading) {
      if (user) {
        // User is authenticated, redirect to appropriate dashboard
        if (isAdmin) {
          navigate('/admin/dashboard', { replace: true });
        } else {
          navigate('/aluno/dashboard', { replace: true });
        }
      } else {
        // User is not authenticated, redirect to login
        navigate('/login', { replace: true });
      }
    }
  }, [user, isLoading, isAdmin, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return null; // Should redirect immediately
};

export default Index;