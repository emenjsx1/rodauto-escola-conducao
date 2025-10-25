import { useState, useEffect } from 'react';

const STUDENT_AUTH_KEY = 'rodauto_student_code';

// Função auxiliar para ler o estado inicial do sessionStorage
const getInitialAuthState = () => {
  if (typeof window !== 'undefined') {
    const storedCode = sessionStorage.getItem(STUDENT_AUTH_KEY);
    if (storedCode) {
      return {
        code: storedCode,
        isAuthenticated: true,
      };
    }
  }
  return {
    code: null,
    isAuthenticated: false,
  };
};

export function useStudentAuth() {
  const initial = getInitialAuthState();
  const [studentCode, setStudentCode] = useState<string | null>(initial.code);
  const [isAuthenticated, setIsAuthenticated] = useState(initial.isAuthenticated);

  // O useEffect agora é usado apenas para garantir que o estado está sincronizado
  // e para lidar com possíveis mudanças externas (embora sessionStorage não dispare eventos).
  // Mantemos o useEffect vazio para evitar re-renderizações desnecessárias após a inicialização síncrona.
  useEffect(() => {
    // Se o estado inicial foi lido, não precisamos fazer nada aqui,
    // a menos que queiramos reagir a eventos de armazenamento, o que é complexo para sessionStorage.
    // A lógica principal de leitura já está na inicialização.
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