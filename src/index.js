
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

// Discord client
const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// ==========================================
// COMMAND LOADER
// ==========================================

client.commands = new Collection();

try {
  const commandsPath = path.join(__dirname, "commands");

  const files = fs.readdirSync(commandsPath)
    .filter(file => file.endsWith(".js"));

  for (const file of files) {
    const command = require(path.join(commandsPath, file));

    if (!command.data || typeof command.execute !== "function") {
      console.warn(`[COMMAND] Invalid file skipped: ${file}`);
      continue;
    }

    client.commands.set(command.data.name, command);

    console.log(`[COMMAND] Loaded: ${command.data.name}`);
  }

  console.log(`[COMMAND] Total loaded: ${client.commands.size}`);
} catch (error) {
  console.error("[COMMAND LOADER ERROR]", error);
  process.exit(1);
}

// ==========================================
// EVENT LOADER
// ==========================================

try {
  const eventsPath = path.join(__dirname, "events");

  const files = fs.readdirSync(eventsPath)
    .filter(file => file.endsWith(".js"));

  for (const file of files) {
    const event = require(path.join(eventsPath, file));

    if (!event.name || typeof event.execute !== "function") {
      console.warn(`[EVENT] Invalid file skipped: ${file}`);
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
} catch (error) {
  console.error("[EVENT LOADER ERROR]", error);
  process.exit(1);
}

// ==========================================
// DISCORD READY
// ==========================================

client.once(Events.ClientReady, readyClient => {
  console.log("================================");
  console.log("DISCORD BOT ONLINE!");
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
// HWID SERVER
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
// DISCORD LOGIN
// ==========================================

const token = process.env.DISCORD_TOKEN;

if (!token || !token.trim()) {
  console.error("[LOGIN ERROR] DISCORD_TOKEN is missing.");
  process.exit(1);
}

console.log("[LOGIN] Token found.");
console.log("[LOGIN] Starting Discord connection...");

client.login(token.trim())
  .then(() => {
    console.log("[LOGIN] Login promise resolved.");
  })
  .catch(error => {
    console.error("[LOGIN FAILED]", error);
  });

// ==========================================
// CONNECTION REPORT
// ==========================================

setTimeout(() => {
  console.log("================================");
  console.log("CONNECTION REPORT");
  console.log("WebSocket status:", client.ws.status);
  console.log("Bot ready:", client.isReady());
  console.log("================================");

  if (!client.isReady()) {
    console.error(
      "[WARNING] Discord connection has not completed."
    );
  }
}, 30000);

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
