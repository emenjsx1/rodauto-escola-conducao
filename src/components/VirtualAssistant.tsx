import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X, Bot, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useRodautoKnowledge } from '@/hooks/use-rodauto-knowledge';
import { ScrollArea } from '@/components/ui/scroll-area';

interface Message {
    id: number;
    text: string;
    sender: 'user' | 'bot';
}

const VirtualAssistant: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        { id: 1, text: "Olá! Eu sou o Assistente Virtual da Rodauto. Como posso ajudar você hoje? (Pergunte sobre cursos, inscrição, exames, etc.)", sender: 'bot' }
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const { getResponse } = useRodautoKnowledge();
    const scrollRef = useRef<HTMLDivElement>(null);

    // Scroll para o final da conversa
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isTyping) return;

        const userMessage: Message = { id: Date.now(), text: input.trim(), sender: 'user' };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        
        // Simular resposta do bot
        setIsTyping(true);
        setTimeout(() => {
            const botResponseText = getResponse(userMessage.text);
            const botMessage: Message = { id: Date.now() + 1, text: botResponseText, sender: 'bot' };
            setMessages(prev => [...prev, botMessage]);
            setIsTyping(false);
        }, 1000);
    };

    const ChatBubble: React.FC<{ message: Message }> = ({ message }) => (
        <div className={cn(
            "flex mb-3",
            message.sender === 'user' ? 'justify-end' : 'justify-start'
        )}>
            <div className={cn(
                "max-w-[80%] p-3 rounded-xl shadow-md",
                message.sender === 'user' 
                    ? 'bg-primary text-primary-foreground rounded-br-none' 
                    : 'bg-muted text-foreground rounded-tl-none'
            )}>
                {message.text}
            </div>
        </div>
    );

    return (
        <>
            {/* Botão Flutuante */}
            <Button 
                size="icon" 
                className="fixed bottom-8 right-8 h-14 w-14 rounded-full shadow-xl z-50 bg-whatsapp hover:bg-whatsapp-hover transition-transform duration-300 hover:scale-105"
                onClick={() => setIsOpen(!isOpen)}
            >
                {isOpen ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
            </Button>

            {/* Chat Modal */}
            {isOpen && (
                <Card className="fixed bottom-24 right-8 w-full max-w-sm h-[450px] z-50 flex flex-col shadow-2xl border-2 border-primary/50">
                    <CardHeader className="bg-primary text-primary-foreground p-4 flex flex-row items-center justify-between rounded-t-lg">
                        <div className="flex items-center">
                            <Bot className="h-6 w-6 mr-2" />
                            <CardTitle className="text-lg">Assistente Rodauto</CardTitle>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-primary-foreground hover:bg-primary-light/50">
                            <X className="h-5 w-5" />
                        </Button>
                    </CardHeader>
                    
                    <ScrollArea className="flex-1 p-4" viewportRef={scrollRef}>
                        {messages.map(msg => <ChatBubble key={msg.id} message={msg} />)}
                        {isTyping && (
                            <div className="flex justify-start mb-3">
                                <div className="max-w-[80%] p-3 rounded-xl bg-muted text-foreground rounded-tl-none flex items-center">
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    Digitando...
                                </div>
                            </div>
                        )}
                    </ScrollArea>

                    <form onSubmit={handleSend} className="p-4 border-t flex space-x-2">
                        <Input 
                            placeholder="Digite sua pergunta..." 
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            disabled={isTyping}
                        />
                        <Button type="submit" size="icon" disabled={!input.trim() || isTyping}>
                            <Send className="h-4 w-4" />
                        </Button>
                    </form>
                </Card>
            )}
        </>
    );
};

export default VirtualAssistant;