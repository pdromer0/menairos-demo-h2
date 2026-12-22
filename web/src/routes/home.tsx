import { Lecturas } from "../lecturas";

// Tab title until the year arrives (hito-1.md, «Título con el año»).
const BASE_TITLE = "Mis lecturas";

export function meta() {
  return [{ title: BASE_TITLE }];
}

export default function Home() {
  return <Lecturas />;
}
