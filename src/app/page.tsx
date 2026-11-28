// "/" leva direto ao calendário. Se a pessoa não estiver logada ou
// aprovada, o proxy (src/proxy.ts) desvia para /login ou para a espera.
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/calendario");
}
