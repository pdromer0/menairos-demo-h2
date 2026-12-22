import { Lecturas } from "../lecturas";

export function meta() {
  return [{ title: "Mis lecturas" }];
}

export default function Home() {
  return <Lecturas />;
}
