import { createRoot } from "react-dom/client";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/noto-serif-kr/600.css";
import "@fontsource/noto-serif-kr/900.css";
import "./style.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
