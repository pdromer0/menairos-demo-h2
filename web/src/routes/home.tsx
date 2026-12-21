import { saludo } from "../saludo";

export default function Home() {
  return (
    <main>
      <h1>{saludo("web")}</h1>
    </main>
  );
}
