import { createRoot } from "react-dom/client";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/gowun-batang/700.css";
import "./style.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
