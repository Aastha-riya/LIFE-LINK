import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () => Response.json({
        status: "UP",
        application: "LifeLink",
        version: "0.0.1-MODULE-0",
        message: "LifeLink backend is running successfully.",
      }, { headers: { "Cache-Control": "no-store" } }),
    },
  },
});