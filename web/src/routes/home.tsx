import { Lecturas } from "../lecturas";
import { TITULO_BASE } from "../titulo";

// Tab title until the year arrives (hito-1.md, «Título con el año»).
export function meta() {
  return [{ title: TITULO_BASE }];
}

export default function Home() {
  return <Lecturas />;
}
