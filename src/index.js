
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const {
    Client,
    Collection,
    GatewayIntentBits,
    Events
} = require("discord.js");

const createHwidServer = require("../server/hwid-server");

console.log("================================");
console.log("AYESHA MAIN STARTING");
console.log("================================");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds
    ],
    failIfNotExists: false
});

client.commands = new Collection();

// Load commands
const commandsPath = path.join(__dirname, "commands");

if (fs.existsSync(commandsPath)) {
    const commandFiles = fs.readdirSync(commandsPath)
        .filter(file => file.endsWith(".js"));

    for (const file of commandFiles) {
        try {
            const filePath = path.join(commandsPath, file);
            const command = require(filePath);

            if (!command.data || typeof command.execute !== "function") {
                console.error(`[COMMAND] Invalid command: ${file}`);
                continue;
            }

            client.commands.set(command.data.name, command);
            console.log(`[COMMAND] Loaded: ${command.data.name}`);
        } catch (error) {
            console.error(`[COMMAND] Failed: ${file}`, error.message);
        }
    }
}

console.log(`[COMMAND] Total: ${client.commands.size}`);

// Load events
const eventsPath = path.join(__dirname, "events");

if (fs.existsSync(eventsPath)) {
    const eventFiles = fs.readdirSync(eventsPath)
        .filter(file => file.endsWith(".js"));

    for (const file of eventFiles) {
        try {
            const filePath = path.join(eventsPath, file);
            const event = require(filePath);

            if (!event.name || typeof event.execute !== "function") {
                console.error(`[EVENT] Invalid event: ${file}`);
                continue;
            }

            if (event.once) {
                client.once(event.name, (...args) =>
                    event.execute(...args, client)
                );
            } else {
                client.on(event.name, (...args) =>
                    event.execute(...args, client)
                );
            }

            console.log(`[EVENT] Loaded: ${event.name}`);
        } catch (error) {
            console.error(`[EVENT] Failed: ${file}`, error.message);
        }
    }
}

console.log("[LOGIN] Checking environment...");

const token = process.env.DISCORD_TOKEN;

if (!token || !token.trim()) {
    console.error("[LOGIN] DISCORD_TOKEN is missing.");
    process.exit(1);
}

console.log("[LOGIN] Token found.");

// Start HWID server
try {
    const port = Number(process.env.PORT) || 3000;

    const server = createHwidServer();

    server.listen(port, "0.0.0.0", () => {
        console.log(`[HTTP] HWID server running on port ${port}`);
    });

    server.on("error", error => {
        console.error("[HTTP] Server error:", error.message);
    });
} catch (error) {
    console.error("[HTTP] Failed to start HWID server:", error);
}

// Discord connection diagnostics
client.once(Events.ClientReady, readyClient => {
    console.log("================================");
    console.log("[READY] Discord bot is ONLINE!");
    console.log(`[READY] Logged in as: ${readyClient.user.tag}`);
    console.log(`[READY] Bot ID: ${readyClient.user.id}`);
    console.log("================================");
});

client.on(Events.ShardConnecting, shardId => {
    console.log(`[DISCORD] Shard ${shardId} connecting...`);
});

client.on(Events.ShardReady, shardId => {
    console.log(`[DISCORD] Shard ${shardId} connected.`);
});

client.on(Events.ShardDisconnect, (event, shardId) => {
    console.error(`[DISCORD] Shard ${shardId} disconnected:`, event.code);
});

client.on(Events.ShardError, (error, shardId) => {
    console.error(`[DISCORD] Shard ${shardId} error:`, error.message);
});

client.on(Events.Error, error => {
    console.error("[DISCORD] Client error:", error.message);
});

client.on(Events.Warn, warning => {
    console.warn("[DISCORD] Warning:", warning);
});

// Login
console.log("[LOGIN] Starting Discord connection...");

client.login(token.trim()).catch(error => {
    console.error("[LOGIN] Discord login failed:");
    console.error(error.message);
    process.exitCode = 1;
});

// Process errors
process.on("unhandledRejection", error => {
    console.error("[PROCESS] Unhandled rejection:", error);
});

process.on("uncaughtException", error => {
    console.error("[PROCESS] Uncaught exception:", error);
});
