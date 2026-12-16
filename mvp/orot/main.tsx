import { createRoot } from "react-dom/client";
import "@fontsource/gothic-a1/400.css";
import "@fontsource/gothic-a1/600.css";
import "@fontsource/gothic-a1/800.css";
import "./style.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
