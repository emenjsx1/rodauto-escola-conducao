import React from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStudentEnrollment } from '@/hooks/use-student-enrollment';
import { Loader2, User, Mail, Phone, MapPin, GraduationCap, DollarSign, FileText, Clock, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Calendar as CalendarComponent } from '@/components/ui/calendar'; // Adicionando importação do componente Calendar

const getPaymentStatusBadge = (status: string | null) => {
    switch (status) {
        case 'approved':
            return <Badge variant="success">Aprovado</Badge>;
        case 'rejected':
            return <Badge variant="destructive">Rejeitado</Badge>;
        case 'review':
            return <Badge variant="warning" className="bg-blue-100 text-blue-700 hover:bg-blue-100">Em Revisão</Badge>;
        case 'pending':
        default:
            return <Badge variant="warning">Pendente</Badge>;
    }
};

const Profile = () => {
  const { enrollment, isLoading } = useStudentEnrollment();

  if (isLoading) {
    return (
      <StudentLayout title="Meu Perfil">
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </StudentLayout>
    );
  }

  if (!enrollment) {
    return (
      <StudentLayout title="Meu Perfil">
        <div className="text-center p-10 bg-card rounded-lg shadow">
          <p className="text-lg text-destructive">Não foi possível carregar os dados do seu perfil.</p>
        </div>
      </StudentLayout>
    );
  }
  
  const isFullyPaid = enrollment.amount_paid >= enrollment.total_price;
  const paymentStatusText = isFullyPaid 
    ? `Pago Total (${enrollment.total_price.toLocaleString('pt-MZ')} MZN)`
    : enrollment.payment_option === 'parcelas' 
    ? `Parcial (${enrollment.amount_paid.toLocaleString('pt-MZ')} MZN pagos)`
    : 'Pendente';

  return (
    <StudentLayout title="Meu Perfil">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Dados Pessoais */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center text-primary">
              <User className="h-6 w-6 mr-2" /> Informações Pessoais
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <InfoItem icon={GraduationCap} label="Código de Estudante" value={enrollment.student_code} isCode />
            <InfoItem icon={User} label="Nome Completo" value={enrollment.full_name} />
            <InfoItem icon={Mail} label="Email" value={enrollment.email} />
            <InfoItem icon={Phone} label="Telefone" value={enrollment.phone} />
            <InfoItem icon={MapPin} label="Cidade" value={enrollment.city} />
            <InfoItem icon={Clock} label="Horário Preferido" value={enrollment.preferred_schedule} />
          </CardContent>
        </Card>

        {/* Dados da Inscrição e Pagamento */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center text-primary">
              <DollarSign className="h-6 w-6 mr-2" /> Detalhes da Inscrição
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <InfoItem icon={FileText} label="Categoria do Curso" value={`Categoria ${enrollment.category}`} />
            <InfoItem icon={DollarSign} label="Preço Total" value={`${enrollment.total_price.toLocaleString('pt-MZ')} MZN`} />
            <InfoItem icon={DollarSign} label="Opção de Pagamento" value={enrollment.payment_option === 'total' ? 'Pagamento Total' : 'Pagamento Parcelado (2x)'} />
            <InfoItem 
                icon={DollarSign} 
                label="Status do Pagamento" 
                value={paymentStatusText} 
                badge={getPaymentStatusBadge(enrollment.payment_status)}
            />
            <InfoItem 
                icon={Calendar} 
                label="Início do Curso (Estimado)" 
                value={enrollment.start_date ? format(new Date(enrollment.start_date), 'dd/MM/yyyy', { locale: ptBR }) : 'Aguardando aprovação de pagamento'} 
            />
          </CardContent>
        </Card>
        
        {/* Documentos (Apenas status) */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center text-primary">
              <FileText className="h-6 w-6 mr-2" /> Documentos
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <InfoItem 
                icon={FileText} 
                label="BI/Passaporte (Frente)" 
                value={enrollment.id_document_url ? 'Enviado' : 'Pendente'} 
                badge={enrollment.id_document_url ? <Badge variant="success">Enviado</Badge> : <Badge variant="destructive">Pendente</Badge>}
            />
            <InfoItem 
                icon={FileText} 
                label="Comprovante de Pagamento" 
                value={enrollment.payment_receipt_url ? 'Enviado' : 'Pendente'} 
                badge={enrollment.payment_receipt_url ? <Badge variant="success">Enviado</Badge> : <Badge variant="destructive">Pendente</Badge>}
            />
          </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

const InfoItem: React.FC<{ icon: React.ElementType, label: string, value: string, isCode?: boolean, badge?: React.ReactNode }> = ({ icon: Icon, label, value, isCode, badge }) => (
    <div className="space-y-1">
        <p className="text-sm font-medium text-muted-foreground flex items-center">
            <Icon className="h-4 w-4 mr-2" /> {label}
        </p>
        <div className="flex items-center space-x-2">
            <p className={isCode ? "font-mono font-bold text-lg text-foreground" : "text-base text-foreground"}>
                {value}
            </p>
            {badge}
        </div>
    </div>
);

export default Profile;