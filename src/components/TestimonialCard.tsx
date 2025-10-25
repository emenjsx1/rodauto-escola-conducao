import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TestimonialCardProps {
  quote: string;
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
}

const TestimonialCard: React.FC<TestimonialCardProps> = ({ quote, author, rating }) => {
  const stars = Array(5).fill(0).map((_, index) => (
    <Star 
      key={index} 
      size={18} 
      className={cn(
        "fill-current",
        index < rating ? "text-yellow-500" : "text-muted-foreground/50"
      )} 
    />
  ));

  return (
    <Card className="h-full flex flex-col justify-between p-6 hover:shadow-lg transition-shadow duration-300">
      <CardContent className="p-0 space-y-4">
        <div className="flex space-x-1 mb-3">
          {stars}
        </div>
        <p className="italic text-lg text-foreground">"{quote}"</p>
      </CardContent>
      <p className="font-semibold text-primary mt-4">— {author}</p>
    </Card>
  );
};

export default TestimonialCard;