import React, { useState, useMemo } from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Loader2, CheckCircle, XCircle, RotateCcw } from 'lucide-react';
import { useQuizQuestions, QuizQuestion } from '@/hooks/use-quiz-questions';
import { useStudentEnrollment } from '@/hooks/use-student-enrollment';
import { cn } from '@/lib/utils';

const Quiz = () => {
  const { enrollment } = useStudentEnrollment();
  const category = enrollment?.category || 'B'; // Default para Categoria B se não houver inscrição
  
  // Busca todas as perguntas para a categoria do aluno
  const { questions, isLoading, refetch } = useQuizQuestions(category);
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, 'A' | 'B' | 'C' | null>>({});
  const [showResult, setShowResult] = useState(false);

  const currentQuestion = questions[currentQuestionIndex];
  const totalQuestions = questions.length;

  const score = useMemo(() => {
    if (!showResult) return 0;
    return questions.reduce((acc, q) => {
      if (userAnswers[q.id] === q.correct_option) {
        return acc + 1;
      }
      return acc;
    }, 0);
  }, [showResult, questions, userAnswers]);

  const handleAnswerSelect = (questionId: string, answer: 'A' | 'B' | 'C') => {
    setUserAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setShowResult(true);
    }
  };

  const handleBack = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleRestart = () => {
    setUserAnswers({});
    setCurrentQuestionIndex(0);
    setShowResult(false);
    refetch(); // Opcional: recarregar perguntas
  };

  if (isLoading) {
    return (
      <StudentLayout title="Simulador de Quiz Teórico">
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </StudentLayout>
    );
  }

  if (totalQuestions === 0) {
    return (
      <StudentLayout title="Simulador de Quiz Teórico">
        <div className="text-center p-10 bg-card rounded-lg shadow">
          <p className="text-lg text-muted-foreground">Nenhuma pergunta encontrada para a Categoria {category}.</p>
          <Button onClick={refetch} className="mt-4"><RotateCcw className="h-4 w-4 mr-2" /> Tentar Recarregar</Button>
        </div>
      </StudentLayout>
    );
  }

  if (showResult) {
    const percentage = (score / totalQuestions) * 100;
    const passed = percentage >= 80; // Assumindo 80% como nota de aprovação

    return (
      <StudentLayout title="Resultado do Quiz">
        <Card className="text-center p-8 max-w-lg mx-auto">
          <CardHeader>
            {passed ? (
              <CheckCircle size={64} className="text-green-500 mx-auto mb-4" />
            ) : (
              <XCircle size={64} className="text-destructive mx-auto mb-4" />
            )}
            <CardTitle className="text-3xl">{passed ? 'Parabéns, Aprovado!' : 'Tente Novamente'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xl font-bold">Pontuação: {score} / {totalQuestions}</p>
            <p className={cn("text-4xl font-extrabold", passed ? "text-green-600" : "text-destructive")}>
              {percentage.toFixed(1)}%
            </p>
            <p className="text-muted-foreground">Você precisa de 80% para aprovação simulada.</p>
          </CardContent>
          <CardFooter className="flex justify-center">
            <Button onClick={handleRestart}><RotateCcw className="h-4 w-4 mr-2" /> Recomeçar Quiz</Button>
          </CardFooter>
        </Card>
      </StudentLayout>
    );
  }

  const question = currentQuestion;
  const options = [
    { key: 'A', text: question.option_a },
    { key: 'B', text: question.option_b },
    { key: 'C', text: question.option_c },
  ] as const;
  
  const selectedAnswer = userAnswers[question.id];
  const isLastQuestion = currentQuestionIndex === totalQuestions - 1;

  return (
    <StudentLayout title="Simulador de Quiz Teórico">
      <div className="max-w-3xl mx-auto space-y-6">
        <p className="text-lg font-semibold">
          Pergunta {currentQuestionIndex + 1} de {totalQuestions} (Categoria {category})
        </p>

        <Card className="shadow-xl">
          <CardHeader>
            {question.image_url && (
                <img src={question.image_url} alt="Sinalização" className="max-h-48 w-auto mx-auto mb-4 rounded-lg border" />
            )}
            <CardTitle className="text-xl font-normal">{question.question_text}</CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup 
              value={selectedAnswer || undefined} 
              onValueChange={(value) => handleAnswerSelect(question.id, value as 'A' | 'B' | 'C')}
              className="space-y-4"
            >
              {options.map((opt) => (
                <Label
                  key={opt.key}
                  htmlFor={`option-${opt.key}`}
                  className={cn(
                    "flex items-center space-x-3 p-4 border rounded-lg cursor-pointer transition-colors",
                    selectedAnswer === opt.key ? "border-primary ring-2 ring-primary/50 bg-primary/5" : "hover:bg-muted/50"
                  )}
                >
                  <RadioGroupItem value={opt.key} id={`option-${opt.key}`} />
                  <span className="font-medium">{opt.key}. {opt.text}</span>
                </Label>
              ))}
            </RadioGroup>
          </CardContent>
          <CardFooter className="flex justify-between pt-6 border-t">
            <Button 
              variant="outline" 
              onClick={handleBack} 
              disabled={currentQuestionIndex === 0}
            >
              Anterior
            </Button>
            <Button 
              onClick={handleNext} 
              disabled={!selectedAnswer}
            >
              {isLastQuestion ? 'Ver Resultado' : 'Próxima Pergunta'}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default Quiz;