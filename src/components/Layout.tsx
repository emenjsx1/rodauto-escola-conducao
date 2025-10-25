import React from "react";
import Header from "./Header";
import Footer from "./Footer";
import WhatsAppFloat from "./WhatsAppFloat";
import AIChat from "./AIChat";
import { MadeWithDyad } from "./made-with-dyad";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-grow">
        {children}
      </main>
      <Footer />
      
      {/* Floating Components */}
      <AIChat />
      <WhatsAppFloat className="bottom-24 right-6 lg:bottom-6 lg:right-24" /> {/* Adjusted position to avoid overlap with AIChat button */}
      <MadeWithDyad />
    </div>
  );
};

export default Layout;