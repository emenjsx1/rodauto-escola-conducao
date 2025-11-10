import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./globals.css";

// Usando createRoot para React 18
createRoot(document.getElementById("root")!).render(<App />);