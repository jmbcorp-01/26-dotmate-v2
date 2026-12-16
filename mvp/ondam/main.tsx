import { createRoot } from "react-dom/client";
import "@fontsource/nanum-myeongjo/400.css";
import "@fontsource/nanum-myeongjo/700.css";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./style.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
