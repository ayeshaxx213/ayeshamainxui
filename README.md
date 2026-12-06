# Discord Scripts Panel & HWID Loader

A complete Discord bot + Express verification server template with key/HWID binding, script panel controls, and a client loader script.

## Setup

1. Copy `.env.example` to `.env` and fill in your Discord bot token, Client ID, Guild ID, and Render/server URL.
2. Put your actual script inside `scripts/payload.lua`.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Register Discord slash commands:
   ```bash
   npm run deploy
   ```
5. Start the bot and verification server:
   ```bash
   npm start
   ```

## Notes for Render Hosting
- Free Render instances spin down after 15 minutes of inactivity and may wipe local changes to `data/hwid_bindings.json` on restart.
- For persistent keys/HWIDs in production, connect a free database (such as MongoDB Atlas, Supabase, or Upstash Redis).
