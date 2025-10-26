import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { EnrollmentData } from "@/types/enrollment"; // Importando o tipo centralizado

export { EnrollmentData }; // Exportando para uso em outros arquivos

const fetchEnrollmentByStudentCode = async (studentCode: string): Promise<EnrollmentData | null> => {
  if (!studentCode) return null;

  const { data, error } = await supabase
    .from('enrollments')
    .select('*')
    .eq('student_code', studentCode)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 means "No rows found"
    throw error;
  }

  return data as EnrollmentData | null;
};

export const useStudentEnrollment = (studentCode: string) => {
  return useQuery<EnrollmentData | null, Error>({
    queryKey: ['studentEnrollment', studentCode],
    queryFn: () => fetchEnrollmentByStudentCode(studentCode),
    enabled: !!studentCode,
  });
};