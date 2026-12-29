import { createRoot } from "react-dom/client";
import "@fontsource/hahmlet/300.css";
import "@fontsource/hahmlet/400.css";
import "@fontsource/hahmlet/600.css";
import "@fontsource/ibm-plex-sans-kr/400.css";
import "@fontsource/ibm-plex-sans-kr/500.css";
import "@fontsource/ibm-plex-sans-kr/600.css";
import "./style.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
