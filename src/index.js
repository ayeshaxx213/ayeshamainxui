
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

client.commands = new Collection();

// LOAD COMMANDS
const commandsPath = path.join(__dirname, "commands");

if (!fs.existsSync(commandsPath)) {
    console.error("[FATAL] Commands folder missing.");
    process.exit(1);
}

for (const file of fs.readdirSync(commandsPath).filter(f => f.endsWith(".js"))) {
    try {
        const command = require(path.join(commandsPath, file));

        if (!command.data || typeof command.execute !== "function") {
            console.error(`[COMMAND] Invalid file: ${file}`);
            continue;
        }

        client.commands.set(command.data.name, command);
        console.log(`[COMMAND] Loaded: ${command.data.name}`);
    } catch (error) {
        console.error(`[COMMAND] ${file}:`, error.message);
    }
}

console.log(`[COMMAND] Total: ${client.commands.size}`);

// LOAD EVENTS
const eventsPath = path.join(__dirname, "events");

if (!fs.existsSync(eventsPath)) {
    console.error("[FATAL] Events folder missing.");
    process.exit(1);
}

let eventCount = 0;

for (const file of fs.readdirSync(eventsPath).filter(f => f.endsWith(".js"))) {
    try {
        const event = require(path.join(eventsPath, file));

        if (!event.name || typeof event.execute !== "function") {
            console.error(`[EVENT] Invalid file: ${file}`);
            continue;
        }

        const handler = (...args) => event.execute(...args, client);

        if (event.once) {
            client.once(event.name, handler);
        } else {
            client.on(event.name, handler);
        }

        eventCount++;
        console.log(`[EVENT] Loaded: ${event.name}`);
    } catch (error) {
        console.error(`[EVENT] ${file}:`, error.message);
    }
}

console.log(`[EVENT] Total: ${eventCount}`);

// START HWID SERVER
const port = Number(process.env.PORT) || 3000;

try {
    const server = createServer();

    server.on("error", error => {
        console.error("[HTTP] Server error:", error.message);
    });

    server.listen(port, "0.0.0.0", () => {
        console.log(`[HTTP] HWID server listening on ${port}`);
    });
} catch (error) {
    console.error("[HTTP] Startup failed:", error);
    process.exit(1);
}

// DISCORD EVENTS
client.once(Events.ClientReady, readyClient => {
    console.log("================================");
    console.log("[READY] AYESHA MAIN ONLINE");
    console.log(`[READY] Bot: ${readyClient.user.tag}`);
    console.log(`[READY] ID: ${readyClient.user.id}`);
    console.log("================================");
});

client.on(Events.ShardConnecting, id => {
    console.log(`[GATEWAY] Shard ${id} connecting`);
});

client.on(Events.ShardReady, id => {
    console.log(`[GATEWAY] Shard ${id} ready`);
});

client.on(Events.ShardDisconnect, (event, id) => {
    console.error(`[GATEWAY] Shard ${id} disconnected: ${event.code}`);
});

client.on(Events.ShardError, (error, id) => {
    console.error(`[GATEWAY] Shard ${id} error: ${error.message}`);
});

client.on(Events.Error, error => {
    console.error("[CLIENT] Error:", error.message);
});

client.on(Events.Warn, warning => {
    console.warn("[CLIENT] Warning:", warning);
});

// DISCORD LOGIN
const token = process.env.DISCORD_TOKEN;

if (!token || !token.trim()) {
    console.error("[LOGIN] Missing DISCORD_TOKEN environment variable.");
    process.exit(1);
}

console.log("[LOGIN] Token found.");
console.log("[LOGIN] Starting Discord login...");

let loginResolved = false;

client.login(token.trim())
    .then(() => {
        loginResolved = true;
        console.log("[LOGIN] Login promise resolved.");
    })
    .catch(error => {
        loginResolved = true;
        console.error("[LOGIN] Login failed:", error.message);
    });

// CONNECTION REPORT
setTimeout(() => {
    console.log("================================");
    console.log("[CONNECTION REPORT]");
    console.log("Bot ready:", client.isReady());
    console.log("Login resolved:", loginResolved);
    console.log("WebSocket status:", client.ws.status);
    console.log("================================");
}, 60000);

// PROCESS ERRORS
process.on("unhandledRejection", error => {
    console.error("[PROCESS] Unhandled rejection:", error);
});

process.on("uncaughtException", error => {
    console.error("[PROCESS] Uncaught exception:", error);
});
