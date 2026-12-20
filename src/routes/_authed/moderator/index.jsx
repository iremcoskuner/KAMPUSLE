import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authed/moderator/")({
  beforeLoad: () => {
    throw redirect({ to: "/moderator/sikayetler" });
  },
});