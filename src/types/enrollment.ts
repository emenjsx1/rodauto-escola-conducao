export type ExamStatus = 'pending' | 'approved' | 'rejected';
export type FinalStatus = 'em_curso' | 'concluido' | 'reprovado';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface EnrollmentData {
  id: string;
  student_code: string;
  full_name: string;
  phone: string;
  email: string;
  city: string;
  category: string;
  preferred_schedule: string;
  total_price: number;
  payment_option: 'total' | 'parcelas';
  amount_paid: number;
  payment_method: string | null;
  transaction_id: string | null;
  payment_receipt_url: string | null;
  payment_status: PaymentStatus;
  created_at: string;
  theoretical_exam_status: ExamStatus | null;
  theoretical_exam_date: string | null;
  theoretical_exam_score: number | null;
  practical_exam_status: ExamStatus | null;
  practical_exam_date: string | null;
  practical_exam_score: number | null;
  final_status: FinalStatus | null;
  notes: string | null;
  id_document_url: string | null;
  payment_approved: boolean | null;
  payment_approved_at: string | null;
  student_account_created: boolean | null;
  id_document_back_url: string | null;
  start_date: string | null; // Adicionado start_date
}

export interface ExamRequest {
  id: string;
  enrollment_id: string;
  exam_type: 'theoretical' | 'practical';
  request_date: string;
  suggested_date: string | null;
  message: string | null;
  status: 'pending' | 'approved' | 'rejected';
  admin_response: string | null;
  scheduled_date: string | null;
  scheduled_time: string | null;
  scheduled_location: string | null;
  created_at: string;
}