import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X, Bot, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';

// URL do Webhook do n8n para o agente de IA
const N8N_AI_WEBHOOK_URL = 'https://n8n.ejss.space/webhook/c2e91813-2bd8-4878-9e84-eff0b742a725';
const SESSION_STORAGE_KEY = 'rodauto_ai_session_id';

interface Message {
    id: number;
    text: string;
    sender: 'user' | 'bot';
}

// Função simples para gerar um UUID (mock)
const generateUUID = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

const VirtualAssistant: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        { id: 1, text: "Olá! Eu sou o Assistente Virtual da Rodauto. Como posso ajudar você hoje? (Pergunte sobre cursos, inscrição, exames, etc.)", sender: 'bot' }
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [sessionId, setSessionId] = useState<string>(() => {
        // Inicializa ou recupera o sessionId
        let id = localStorage.getItem(SESSION_STORAGE_KEY);
        if (!id) {
            id = generateUUID();
            localStorage.setItem(SESSION_STORAGE_KEY, id);
        }
        return id;
    });
    const scrollRef = useRef<HTMLDivElement>(null);

    // Scroll para o final da conversa
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const getAiResponse = async (query: string, currentSessionId: string): Promise<string> => {
        try {
            const response = await fetch(N8N_AI_WEBHOOK_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    query,
                    sessionId: currentSessionId, // Enviando o ID da sessão
                }),
            });

            if (!response.ok) {
                throw new Error(`Webhook returned status ${response.status}`);
            }
            
            const data = await response.json();
            
            // LOGGING PARA DEBUG
            console.log('AI Webhook Response Data:', data);
            
            let botResponseText = '';

            // 1. Tenta extrair de campos comuns (response, text, output)
            if (data.response && typeof data.response === 'string' && data.response.trim().length > 0) {
                botResponseText = data.response;
            } else if (data.text && typeof data.text === 'string' && data.text.trim().length > 0) {
                botResponseText = data.text;
            } else if (data.output && typeof data.output === 'string' && data.output.trim().length > 0) {
                botResponseText = data.output;
            }
            
            // 2. Se a resposta for um objeto aninhado (comum em outputs de LLM)
            if (!botResponseText && data.json && data.json.ai_response) {
                botResponseText = data.json.ai_response;
            }
            
            if (botResponseText) {
                return botResponseText;
            }
            
            // Fallback
            return "Desculpe, o agente de IA não conseguiu gerar uma resposta.";

        } catch (error) {
            console.error('Error communicating with AI Webhook:', error);
            toast.error("Erro de comunicação com o assistente de IA.");
            return "Desculpe, estou com problemas de conexão. Por favor, tente novamente mais tarde ou use os nossos contactos.";
        }
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isTyping) return;

        const userQuery = input.trim();
        const userMessage: Message = { id: Date.now(), text: userQuery, sender: 'user' };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        
        setIsTyping(true);
        
        // Passa o sessionId para a função de resposta
        const botResponseText = await getAiResponse(userQuery, sessionId);
        
        const botMessage: Message = { id: Date.now() + 1, text: botResponseText, sender: 'bot' };
        setMessages(prev => [...prev, botMessage]);
        setIsTyping(false);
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
                <Card className="fixed bottom-24 right-8 w-[85vw] max-w-xs h-[400px] z-50 flex flex-col shadow-2xl border-2 border-primary/50 sm:w-full sm:max-w-sm sm:h-[450px]">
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