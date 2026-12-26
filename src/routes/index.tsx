import { createFileRoute } from "@tanstack/react-router";
import { Desk } from "@/components/jarvis/Desk";
import { voiceDesk } from "@/lib/jarvis/speak";

export const Route = createFileRoute("/")({
  loader: () => voiceDesk(),
  component: Home,
});

function Home() {
  const desk = Route.useLoaderData();
  return <Desk voice={desk} />;
}
