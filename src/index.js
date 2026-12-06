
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

console.log("Starting Ayesha Main bot...");

// Create Discord client
const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// Commands
client.commands = new Collection();

const commandsPath = path.join(__dirname, "commands");

try {
  const commandFiles = fs
    .readdirSync(commandsPath)
    .filter((file) => file.endsWith(".js"));

  for (const file of commandFiles) {
    const command = require(path.join(commandsPath, file));

    if (!command.data || !command.execute) {
      console.warn(`Skipping invalid command: ${file}`);
      continue;
    }

    client.commands.set(command.data.name, command);
    console.log(`Loaded command: ${command.data.name}`);
  }

  console.log(`Loaded ${client.commands.size} commands.`);
} catch (error) {
  console.error("COMMAND LOADING ERROR:", error);
  process.exit(1);
}

// Events
const eventsPath = path.join(__dirname, "events");

try {
  const eventFiles = fs
    .readdirSync(eventsPath)
    .filter((file) => file.endsWith(".js"));

  for (const file of eventFiles) {
    const event = require(path.join(eventsPath, file));

    if (!event.name || typeof event.execute !== "function") {
      console.warn(`Skipping invalid event: ${file}`);
      continue;
    }

    if (event.once) {
      client.once(event.name, (...args) => event.execute(...args));
    } else {
      client.on(event.name, (...args) => event.execute(...args));
    }

    console.log(`Loaded event: ${event.name}`);
  }

  console.log(`Loaded ${eventFiles.length} event files.`);
} catch (error) {
  console.error("EVENT LOADING ERROR:", error);
  process.exit(1);
}

// Discord ready confirmation
client.once(Events.ClientReady, (readyClient) => {
  console.log("--------------------------------");
  console.log("DISCORD BOT IS ONLINE!");
  console.log(`Bot username: ${readyClient.user.tag}`);
  console.log(`Bot ID: ${readyClient.user.id}`);
  console.log("--------------------------------");
});

// Discord errors
client.on(Events.Error, (error) => {
  console.error("DISCORD CLIENT ERROR:", error);
});

client.on(Events.Warn, (warning) => {
  console.warn("DISCORD WARNING:", warning);
});

// Process errors
process.on("unhandledRejection", (error) => {
  console.error("UNHANDLED REJECTION:", error);
});

process.on("uncaughtException", (error) => {
  console.error("UNCAUGHT EXCEPTION:", error);
  process.exit(1);
});

// HWID HTTP server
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

if (!token) {
  console.error("ERROR: DISCORD_TOKEN is missing!");
  process.exit(1);
}

console.log("Discord token found. Connecting to Discord...");

client.login(token).catch((error) => {
  console.error("DISCORD LOGIN FAILED:", error);
  process.exit(1);
});
