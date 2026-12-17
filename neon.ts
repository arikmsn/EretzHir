import { defineConfig } from "@neon/config/v1";

// Applied with `neon deploy` (after `neon link` to project twilight-lab-54016940).
export default defineConfig({
  aiGateway: true,
  functions: {
    game: {
      name: "Eretz Ir game server",
      source: "./functions/game.js",
      env: {
        // Browser origins allowed to open the WebSocket and call /judge.
        ALLOWED_ORIGINS: "http://localhost:5173,http://127.0.0.1:5173,https://eretz-ir-lemon.vercel.app,https://eretz-ir-arikmsns-projects.vercel.app",
        JUDGE_MODEL: "claude-haiku-5-5",
      },
      dev: { port: 8787 },
    },
  },
});
