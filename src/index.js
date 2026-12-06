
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
console.log("Starting Ayesha Main...");
console.log("================================");

// Discord client
const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.commands = new Collection();

// Load commands
const commandsPath = path.join(__dirname, "commands");

try {
  const commandFiles = fs
    .readdirSync(commandsPath)
    .filter(file => file.endsWith(".js"));

  for (const file of commandFiles) {
    const command = require(path.join(commandsPath, file));

    if (!command.data || !command.execute) {
      console.warn(`Skipping invalid command: ${file}`);
      continue;
    }

    client.commands.set(command.data.name, command);
    console.log(`Loaded command: ${command.data.name}`);
  }

  console.log(`Total commands loaded: ${client.commands.size}`);
} catch (error) {
  console.error("COMMAND LOADING ERROR:", error);
  process.exit(1);
}

// Load events
const eventsPath = path.join(__dirname, "events");

try {
  const eventFiles = fs
    .readdirSync(eventsPath)
    .filter(file => file.endsWith(".js"));

  for (const file of eventFiles) {
    const event = require(path.join(eventsPath, file));

    if (!event.name || typeof event.execute !== "function") {
      console.warn(`Skipping invalid event: ${file}`);
      continue;
    }

    if (event.once) {
      client.once(event.name, (...args) => {
        Promise.resolve(event.execute(...args)).catch(error => {
          console.error(`EVENT ERROR (${event.name}):`, error);
        });
      });
    } else {
      client.on(event.name, (...args) => {
        Promise.resolve(event.execute(...args)).catch(error => {
          console.error(`EVENT ERROR (${event.name}):`, error);
        });
      });
    }

    console.log(`Loaded event: ${event.name}`);
  }

  console.log(`Total event files loaded: ${eventFiles.length}`);
} catch (error) {
  console.error("EVENT LOADING ERROR:", error);
  process.exit(1);
}

// Discord ready event
client.once(Events.ClientReady, readyClient => {
  console.log("================================");
  console.log("DISCORD BOT IS ONLINE!");
  console.log(`Username: ${readyClient.user.tag}`);
  console.log(`Bot ID: ${readyClient.user.id}`);
  console.log(`Servers: ${readyClient.guilds.cache.size}`);
  console.log("================================");
});

// Gateway connection diagnostics
client.on("shardConnecting", shardId => {
  console.log(`SHARD ${shardId}: CONNECTING`);
});

client.on("shardReady", shardId => {
  console.log(`SHARD ${shardId}: READY`);
});

client.on("shardDisconnect", (closeEvent, shardId) => {
  console.error(
    `SHARD ${shardId}: DISCONNECTED`,
    `Code: ${closeEvent.code}`,
    `Reason: ${closeEvent.reason || "No reason provided"}`
  );
});

client.on("shardReconnecting", shardId => {
  console.log(`SHARD ${shardId}: RECONNECTING`);
});

client.on("shardError", (error, shardId) => {
  console.error(`SHARD ${shardId} ERROR:`, error);
});

// General Discord errors
client.on(Events.Error, error => {
  console.error("DISCORD CLIENT ERROR:", error);
});

client.on(Events.Warn, warning => {
  console.warn("DISCORD WARNING:", warning);
});

// Process errors
process.on("unhandledRejection", error => {
  console.error("UNHANDLED REJECTION:", error);
});

process.on("uncaughtException", error => {
  console.error("UNCAUGHT EXCEPTION:", error);
  process.exit(1);
});

// Start HWID HTTP server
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

// Discord login
const token = process.env.DISCORD_TOKEN;

if (!token || !token.trim()) {
  console.error("ERROR: DISCORD_TOKEN is missing or empty!");
  process.exit(1);
}

console.log("Discord token found.");
console.log("Attempting Discord Gateway connection...");

client.login(token.trim())
  .then(() => {
    console.log("Discord login request accepted.");
  })
  .catch(error => {
    console.error("DISCORD LOGIN FAILED:", error);
    process.exit(1);
  });
