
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

// COMMAND LOADER
const commandsPath = path.join(__dirname, "commands");

if (!fs.existsSync(commandsPath)) {
    console.error("[COMMAND] Commands folder missing.");
    process.exit(1);
}

for (const file of fs.readdirSync(commandsPath).filter(f => f.endsWith(".js"))) {
    try {
        const command = require(path.join(commandsPath, file));

        if (!command.data || typeof command.execute !== "function") {
            console.error(`[COMMAND] Invalid command: ${file}`);
            continue;
        }

        client.commands.set(command.data.name, command);
        console.log(`[COMMAND] Loaded: ${command.data.name}`);
    } catch (error) {
        console.error(`[COMMAND] Failed ${file}:`, error.message);
    }
}

console.log(`[COMMAND] Total: ${client.commands.size}`);

// EVENT LOADER
const eventsPath = path.join(__dirname, "events");

if (!fs.existsSync(eventsPath)) {
    console.error("[EVENT] Events folder missing.");
    process.exit(1);
}

for (const file of fs.readdirSync(eventsPath).filter(f => f.endsWith(".js"))) {
    try {
        const event = require(path.join(eventsPath, file));

        if (!event.name || typeof event.execute !== "function") {
            console.error(`[EVENT] Invalid event: ${file}`);
            continue;
        }

        const handler = (...args) => event.execute(...args, client);

        if (event.once) {
            client.once(event.name, handler);
        } else {
            client.on(event.name, handler);
        }

        console.log(`[EVENT] Loaded: ${event.name}`);
    } catch (error) {
        console.error(`[EVENT] Failed ${file}:`, error.message);
    }
}

// HWID HTTP SERVER
const port = Number(process.env.PORT) || 3000;

try {
    const server = createServer();

    server.on("error", error => {
        console.error("[HTTP] Server error:", error.message);
    });

    server.listen(port, "0.0.0.0", () => {
        console.log(`[HTTP] HWID server running on port ${port}`);
    });
} catch (error) {
    console.error("[HTTP] Startup failed:", error);
    process.exit(1);
}

// DISCORD EVENTS
client.once(Events.ClientReady, readyClient => {
    console.log("================================");
    console.log("[READY] AYESHA MAIN ONLINE!");
    console.log(`[READY] Username: ${readyClient.user.tag}`);
    console.log(`[READY] User ID: ${readyClient.user.id}`);
    console.log("================================");
});

client.on(Events.ShardConnecting, shardId => {
    console.log(`[DISCORD] Shard ${shardId} connecting.`);
});

client.on(Events.ShardReady, shardId => {
    console.log(`[DISCORD] Shard ${shardId} connected.`);
});

client.on(Events.ShardDisconnect, (event, shardId) => {
    console.error(`[DISCORD] Shard ${shardId} disconnected. Code: ${event.code}`);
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

// LOGIN
const token = process.env.DISCORD_TOKEN;

if (!token || !token.trim()) {
    console.error("[LOGIN] DISCORD_TOKEN is missing.");
    process.exit(1);
}

console.log("[LOGIN] Token found.");
console.log("[LOGIN] Connecting to Discord Gateway...");

let loginSettled = false;

client.login(token.trim())
    .then(() => {
        loginSettled = true;
        console.log("[LOGIN] Discord login promise resolved.");
    })
    .catch(error => {
        loginSettled = true;
        console.error("[LOGIN] Discord login failed:", error.message);
    });

// CONNECTION WATCHDOG
setTimeout(() => {
    if (!client.isReady()) {
        console.error("================================");
        console.error("[TIMEOUT] Discord is not ready.");
        console.error(`[TIMEOUT] Login promise settled: ${loginSettled}`);
        console.error(`[TIMEOUT] WebSocket status: ${client.ws.status}`);
        console.error("[TIMEOUT] Check Discord connectivity and Render logs.");
        console.error("================================");
    }
}, 60000);

// PROCESS ERRORS
process.on("unhandledRejection", error => {
    console.error("[PROCESS] Unhandled rejection:", error);
});

process.on("uncaughtException", error => {
    console.error("[PROCESS] Uncaught exception:", error);
});
