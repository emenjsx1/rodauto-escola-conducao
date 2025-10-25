import React, { useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const AIChat: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Olá! Sou o Assistente Rodauto. Como posso ajudar você hoje? Pergunte sobre cursos, preços ou horários." }
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const newMessage: Message = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, newMessage]);
    setInput("");
    setIsLoading(true);

    // Placeholder for API call (Section 14.1)
    setTimeout(() => {
      const mockResponse = { role: 'assistant', content: `Entendi que você perguntou sobre "${newMessage.content}". No momento, estou apenas simulando uma resposta. Para informações reais, consulte a documentação ou ligue para +258 84 XXX XXX.` };
      setMessages(prev => [...prev, mockResponse as Message]);
      setIsLoading(false);
    }, 1500);
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-medium transition-transform duration-300 hover:scale-105",
          isOpen && "hidden" // Hide button when dialog is open
        )}
        aria-label="Abrir Chat AI"
      >
        <MessageCircle size={28} />
      </button>

      {/* Chat Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="fixed bottom-6 right-6 h-[500px] w-[384px] translate-x-0 translate-y-0 rounded-lg p-0 sm:max-w-[384px]">
          <DialogHeader className="bg-primary p-4 text-primary-foreground rounded-t-[10px]">
            <DialogTitle className="flex justify-between items-center font-heading">
              Assistente Rodauto
              <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-primary-foreground hover:bg-primary-hover">
                <X size={20} />
              </Button>
            </DialogTitle>
            <p className="text-sm opacity-80">Online agora</p>
          </DialogHeader>
          
          <div className="flex flex-col h-full p-4 overflow-y-auto space-y-3 bg-muted/20">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={cn(
                  "max-w-[80%] p-3 rounded-lg text-sm",
                  msg.role === 'user'
                    ? "self-end bg-primary text-primary-foreground"
                    : "self-start bg-white text-foreground shadow-md",
                )}
              >
                {msg.content}
              </div>
            ))}
            {isLoading && (
              <div className="self-start bg-white text-foreground shadow-md max-w-[80%] p-3 rounded-lg text-sm italic">
                Digitando...
              </div>
            )}
            <div className="flex-grow" /> {/* Spacer */}
          </div>

          <form onSubmit={handleSend} className="flex p-4 border-t">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Digite sua mensagem..."
              className="flex-1 mr-2"
              disabled={isLoading}
            />
            <Button type="submit" size="icon" disabled={isLoading}>
              <Send size={18} />
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AIChat;