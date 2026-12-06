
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

console.log("Starting Ayesha Main...");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.commands = new Collection();

// Load commands
try {
  const commandsPath = path.join(__dirname, "commands");

  for (const file of fs.readdirSync(commandsPath).filter(f => f.endsWith(".js"))) {
    const command = require(path.join(commandsPath, file));

    if (!command.data || !command.execute) {
      console.warn(`Skipping invalid command: ${file}`);
      continue;
    }

    client.commands.set(command.data.name, command);
    console.log(`Loaded command: ${command.data.name}`);
  }

  console.log(`Commands loaded: ${client.commands.size}`);
} catch (error) {
  console.error("COMMAND ERROR:", error);
  process.exit(1);
}

// Load events
try {
  const eventsPath = path.join(__dirname, "events");
  const eventFiles = fs.readdirSync(eventsPath).filter(f => f.endsWith(".js"));

  for (const file of eventFiles) {
    const event = require(path.join(eventsPath, file));

    if (!event.name || typeof event.execute !== "function") {
      console.warn(`Skipping invalid event: ${file}`);
      continue;
    }

    const handler = (...args) => {
      Promise.resolve(event.execute(...args)).catch(error => {
        console.error(`EVENT ERROR (${event.name}):`, error);
      });
    };

    if (event.once) {
      client.once(event.name, handler);
    } else {
      client.on(event.name, handler);
    }

    console.log(`Loaded event: ${event.name}`);
  }
} catch (error) {
  console.error("EVENT LOADING ERROR:", error);
  process.exit(1);
}

// Discord ready
client.once(Events.ClientReady, readyClient => {
  console.log("================================");
  console.log("DISCORD BOT IS ONLINE!");
  console.log(`Username: ${readyClient.user.tag}`);
  console.log(`Bot ID: ${readyClient.user.id}`);
  console.log(`Servers: ${readyClient.guilds.cache.size}`);
  console.log("================================");
});

// Gateway diagnostics
client.on("shardConnecting", id => {
  console.log(`SHARD ${id}: CONNECTING`);
});

client.on("shardReady", id => {
  console.log(`SHARD ${id}: READY`);
});

client.on("shardDisconnect", (event, id) => {
  console.error(`SHARD ${id}: DISCONNECTED`, {
    code: event.code,
    reason: event.reason
  });
});

client.on("shardReconnecting", id => {
  console.log(`SHARD ${id}: RECONNECTING`);
});

client.on("shardError", (error, id) => {
  console.error(`SHARD ${id} ERROR:`, error);
});

client.on(Events.Error, error => {
  console.error("DISCORD CLIENT ERROR:", error);
});

client.on(Events.Warn, warning => {
  console.warn("DISCORD WARNING:", warning);
});

// Process diagnostics
process.on("unhandledRejection", error => {
  console.error("UNHANDLED REJECTION:", error);
});

process.on("uncaughtException", error => {
  console.error("UNCAUGHT EXCEPTION:", error);
  process.exit(1);
});

// Start HWID server
try {
  const app = createServer();
  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`HTTP server running on port ${PORT}`);
  });
} catch (error) {
  console.error("HWID SERVER ERROR:", error);
  process.exit(1);
}

// Validate token
const token = process.env.DISCORD_TOKEN;

if (!token || !token.trim()) {
  console.error("DISCORD_TOKEN is missing or empty!");
  process.exit(1);
}

// Start Discord login
console.log("Discord token found.");
console.log("Starting Discord Gateway login...");

let loginFinished = false;

const loginTimeout = setTimeout(() => {
  if (!loginFinished) {
    console.error("DISCORD LOGIN TIMEOUT: Login has not completed after 30 seconds.");
    console.error("Check the token, outbound network connectivity, and Discord Gateway availability.");
  }
}, 30000);

client.login(token.trim())
  .then(() => {
    loginFinished = true;
    clearTimeout(loginTimeout);
    console.log("Discord login promise resolved.");
  })
  .catch(error => {
    loginFinished = true;
    clearTimeout(loginTimeout);
    console.error("DISCORD LOGIN FAILED:", error);
  });

// Final status check
setTimeout(() => {
  console.log("================================");
  console.log("DISCORD CONNECTION DIAGNOSTIC");
  console.log("WebSocket status:", client.ws.status);
  console.log("Bot ready:", client.isReady());
  console.log("Login promise resolved:", loginFinished);
  console.log("================================");
}, 35000);
