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
        JUDGE_MODEL: "gpt-oss-120b",
        // Claude judge: when ANTHROPIC_API_KEY is set the judge calls the Anthropic API
        // instead of Neon AI Gateway. Put the key in .env.local (never in git) and run
        // `npx neon deploy --env .env.local`. "skip" keeps the deployed key when a deploy
        // runs without it.
        ANTHROPIC_API_KEY: { value: process.env.ANTHROPIC_API_KEY, required: false, onUndefined: "skip" },
        CLAUDE_MODEL: "claude-opus-5-5",
        OPPONENT_DAILY_CAP: "1500",
      },
      dev: { port: 8787 },
    },
  },
});
