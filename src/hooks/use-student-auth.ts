import { useState, useEffect } from 'react';

const STUDENT_AUTH_KEY = 'rodauto_student_code';

export function useStudentAuth() {
  const [studentCode, setStudentCode] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedCode = sessionStorage.getItem(STUDENT_AUTH_KEY);
      if (storedCode) {
        setStudentCode(storedCode);
        setIsAuthenticated(true);
      }
    }
  }, []);

  const login = (code: string) => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(STUDENT_AUTH_KEY, code);
      setStudentCode(code);
      setIsAuthenticated(true);
    }
  };

  const logout = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(STUDENT_AUTH_KEY);
      setStudentCode(null);
      setIsAuthenticated(false);
    }
  };

  return {
    studentCode,
    isAuthenticated,
    login,
    logout,
  };
}