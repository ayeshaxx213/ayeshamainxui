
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

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// ==========================================
// LOAD COMMANDS
// ==========================================

client.commands = new Collection();

try {
  const commandsPath = path.join(__dirname, "commands");

  const files = fs.readdirSync(commandsPath)
    .filter(file => file.endsWith(".js"));

  for (const file of files) {
    const command = require(path.join(commandsPath, file));

    if (!command.data || typeof command.execute !== "function") {
      console.warn(`Invalid command skipped: ${file}`);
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
      console.warn(`[EVENT] Invalid event skipped: ${file}`);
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
  console.error("[EVENT LOADING ERROR]", error);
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

client.on("debug", message => {
  console.log(`[DISCORD DEBUG] ${message}`);
});

client.on("shardConnecting", id => {
  console.log(`[GATEWAY] Shard ${id} connecting`);
});

client.on("shardReady", id => {
  console.log(`[GATEWAY] Shard ${id} ready`);
});

client.on("shardDisconnect", (event, id) => {
  console.error(`[GATEWAY] Shard ${id} disconnected`);
  console.error("Close code:", event.code);
  console.error("Reason:", event.reason || "Not provided");
});

client.on("shardReconnecting", id => {
  console.log(`[GATEWAY] Shard ${id} reconnecting`);
});

client.on("shardError", (error, id) => {
  console.error(`[GATEWAY] Shard ${id} error:`, error);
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
    console.log(`[HTTP] Server running on port ${PORT}`);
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
  console.error("[LOGIN ERROR] DISCORD_TOKEN is missing!");
  process.exit(1);
}

console.log("[LOGIN] Token environment variable found.");
console.log("[LOGIN] Connecting to Discord Gateway...");

let loginResolved = false;

client.login(token.trim())
  .then(() => {
    loginResolved = true;
    console.log("[LOGIN] Discord login promise resolved.");
  })
  .catch(error => {
    loginResolved = true;
    console.error("[LOGIN FAILED]", error);
  });

// ==========================================
// CONNECTION STATUS CHECK
// ==========================================

setTimeout(() => {
  console.log("================================");
  console.log("DISCORD CONNECTION REPORT");
  console.log("WebSocket status:", client.ws.status);
  console.log("Bot ready:", client.isReady());
  console.log("Login promise resolved:", loginResolved);
  console.log("================================");
}, 15000);

setTimeout(() => {
  if (!client.isReady()) {
    console.error("[WARNING] Bot is still not ready after 45 seconds.");
    console.error("[WARNING] Check the Gateway debug messages above.");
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
