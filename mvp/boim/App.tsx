import { useEffect } from "react";
import { useHashRoute, useStored, ymd } from "../shared/store";
import { seedTickets, type Ticket } from "./data";
import Home from "./Home";
import ShowPage from "./ShowPage";
import SeatPage from "./SeatPage";
import DrawPage from "./DrawPage";
import MyPage from "./MyPage";
import MobileApp from "./MobileApp";
import { Header, Footer } from "./parts";

export type Ctx = {
  go: (r: string) => void;
  tickets: Ticket[];
  setTickets: (v: Ticket[] | ((p: Ticket[]) => Ticket[])) => void;
};

export default function App() {
  const [route, go] = useHashRoute("");
  const [tickets, setTickets] = useStored<Ticket[]>(`boim:tickets:${ymd(new Date())}`, seedTickets);
  const [seg, arg] = route.split("/");
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
  const ctx: Ctx = { go, tickets, setTickets };

  if (seg === "app") return <MobileApp ctx={ctx} tab={arg} />;

  let page;
  if (seg === "show") page = <ShowPage ctx={ctx} id={arg} />;
  else if (seg === "seats") page = <SeatPage ctx={ctx} perfId={arg} />;
  else if (seg === "draw") page = <DrawPage ctx={ctx} id={arg} />;
  else if (seg === "my") page = <MyPage ctx={ctx} />;
  else page = <Home ctx={ctx} />;

  return (
    <div className="min-h-screen flex flex-col">
      <Header ctx={ctx} active={seg || "home"} />
      <main className="flex-1">{page}</main>
      <Footer />
    </div>
  );
}
