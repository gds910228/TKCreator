// Trigger.dev client initialization
import { client } from "@trigger.dev/sdk";

export const triggerClient = client({
  id: "TKCreator-tasks",
  apiKey: process.env.TRIGGER_API_KEY,
  endpoint: process.env.TRIGGER_API_URL || "https://api.trigger.dev",
});

// Export tasks
export * from "./tasks/video-generation";
