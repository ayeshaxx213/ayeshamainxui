
require("dotenv").config();

const fs = require("fs");
const path = require("path");

const {
  Client,
  Collection,
  GatewayIntentBits,
  Events
} = require("discord.js");

const { createServer } = require("../server/hwid-server");

console.log("================================");
console.log("AYESHA MAIN STARTING");
console.log("================================");

// ==========================================
// DISCORD CLIENT
// ==========================================

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.commands = new Collection();

// ==========================================
// LOAD COMMANDS
// ==========================================

try {
  const commandsPath = path.join(__dirname, "commands");

  const files = fs.readdirSync(commandsPath)
    .filter(file => file.endsWith(".js"));

  for (const file of files) {
    const command = require(path.join(commandsPath, file));

    if (!command.data || typeof command.execute !== "function") {
      console.warn(`[COMMAND] Skipped invalid file: ${file}`);
      continue;
    }

    client.commands.set(command.data.name, command);

    console.log(`[COMMAND] Loaded: ${command.data.name}`);
  }

  console.log(`[COMMAND] Total: ${client.commands.size}`);

} catch (error) {
  console.error("[COMMAND ERROR]", error);
  process.exit(1);
}

// ==========================================
// LOAD EVENTS
// ==========================================

try {
  const eventsPath = path.join(__dirname, "events");

  const files = fs.readdirSync(eventsPath)
    .filter(file => file.endsWith(".js"));

  for (const file of files) {
    const event = require(path.join(eventsPath, file));

    if (!event.name || typeof event.execute !== "function") {
      console.warn(`[EVENT] Skipped invalid file: ${file}`);
      continue;
    }

    const handler = (...args) => {
      Promise.resolve(event.execute(...args)).catch(error => {
        console.error(`[EVENT ERROR: ${event.name}]`, error);
      });
    };

    if (event.once) {
      client.once(event.name, handler);
    } else {
      client.on(event.name, handler);
    }

    console.log(`[EVENT] Loaded: ${event.name}`);
  }

  console.log(`[EVENT] Total: ${files.length}`);

} catch (error) {
  console.error("[EVENT ERROR]", error);
  process.exit(1);
}

// ==========================================
// BOT READY
// ==========================================

client.once(Events.ClientReady, readyClient => {
  console.log("================================");
  console.log("DISCORD BOT IS ONLINE!");
  console.log(`Username: ${readyClient.user.tag}`);
  console.log(`Bot ID: ${readyClient.user.id}`);
  console.log(`Servers: ${readyClient.guilds.cache.size}`);
  console.log("================================");
});

// ==========================================
// GATEWAY DIAGNOSTICS
// ==========================================

client.on("shardConnecting", id => {
  console.log(`[GATEWAY] Shard ${id}: CONNECTING`);
});

client.on("shardReady", id => {
  console.log(`[GATEWAY] Shard ${id}: READY`);
});

client.on("shardDisconnect", (event, id) => {
  console.error(`[GATEWAY] Shard ${id}: DISCONNECTED`);
  console.error("Code:", event.code);
  console.error("Reason:", event.reason || "Not provided");
});

client.on("shardReconnecting", id => {
  console.log(`[GATEWAY] Shard ${id}: RECONNECTING`);
});

client.on("shardError", (error, id) => {
  console.error(`[GATEWAY] Shard ${id} ERROR:`, error);
});

client.on(Events.Error, error => {
  console.error("[DISCORD CLIENT ERROR]", error);
});

client.on(Events.Warn, warning => {
  console.warn("[DISCORD WARNING]", warning);
});

// ==========================================
// HWID HTTP SERVER
// ==========================================

try {
  const app = createServer();
  const PORT = process.env.PORT || 3000;

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[HTTP] HWID server running on port ${PORT}`);
  });

} catch (error) {
  console.error("[HWID SERVER ERROR]", error);
  process.exit(1);
}

// ==========================================
// TOKEN VALIDATION
// ==========================================

const token = process.env.DISCORD_TOKEN;

if (!token || !token.trim()) {
  console.error("[LOGIN ERROR] DISCORD_TOKEN is missing!");
  process.exit(1);
}

console.log("[LOGIN] Token environment variable found.");

// ==========================================
// DISCORD API CONNECTION TEST
// ==========================================

async function testDiscordAPI() {
  console.log("[API TEST] Checking Discord API...");

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 12000);

  try {
    const response = await fetch(
      "https://discord.com/api/v10/gateway/bot",
      {
        method: "GET",
        headers: {
          Authorization: `Bot ${token.trim()}`
        },
        signal: controller.signal
      }
    );

    console.log(`[API TEST] HTTP status: ${response.status}`);

    if (response.ok) {
      const data = await response.json();

      console.log("[API TEST] Discord API connection successful.");
      console.log("[API TEST] Gateway URL received:", Boolean(data.url));
      console.log("[API TEST] Recommended shards:", data.shards);

    } else {
      const message = await response.text();

      console.error("[API TEST] Discord rejected the request.");
      console.error("[API TEST] Response:", message.slice(0, 500));
    }

  } catch (error) {
    console.error("[API TEST] CONNECTION FAILED:", error.name);
    console.error("[API TEST] Message:", error.message);

  } finally {
    clearTimeout(timeout);
  }
}

// ==========================================
// DISCORD LOGIN
// ==========================================

console.log("[LOGIN] Starting Discord Gateway login...");

client.login(token.trim())
  .then(() => {
    console.log("[LOGIN] Discord login promise resolved.");
  })
  .catch(error => {
    console.error("[LOGIN FAILED]", error);
  });

// Run API test separately
testDiscordAPI();

// ==========================================
// CONNECTION REPORT
// ==========================================

setTimeout(() => {
  console.log("================================");
  console.log("DISCORD CONNECTION REPORT");
  console.log("WebSocket status:", client.ws.status);
  console.log("Bot ready:", client.isReady());
  console.log("================================");
}, 20000);

setTimeout(() => {
  if (!client.isReady()) {
    console.error("[WARNING] Bot is not ready after 45 seconds.");
  }
}, 45000);

// ==========================================
// PROCESS ERRORS
// ==========================================

process.on("unhandledRejection", error => {
  console.error("[UNHANDLED REJECTION]", error);
});

process.on("uncaughtException", error => {
  console.error("[UNCAUGHT EXCEPTION]", error);
  process.exit(1);
});
