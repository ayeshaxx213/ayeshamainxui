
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

for (const file of fs.readdirSync(commandsPath).filter(file => file.endsWith(".js"))) {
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

// LOAD EVENTS
const eventsPath = path.join(__dirname, "events");

for (const file of fs.readdirSync(eventsPath).filter(file => file.endsWith(".js"))) {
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

console.log(`[EVENT] Total: ${client.eventNames().length}`);

// START HWID SERVER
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
    console.error("[HTTP] Failed to start:", error);
    process.exit(1);
}

// DISCORD READY
client.once(Events.ClientReady, readyClient => {
    console.log("================================");
    console.log("[READY] AYESHA MAIN IS ONLINE!");
    console.log(`[READY] Bot: ${readyClient.user.tag}`);
    console.log(`[READY] ID: ${readyClient.user.id}`);
    console.log(`[READY] Guilds: ${readyClient.guilds.cache.size}`);
    console.log("================================");
});

// CONNECTION DIAGNOSTICS
client.on(Events.ShardConnecting, id => {
    console.log(`[DISCORD] Shard ${id} connecting...`);
});

client.on(Events.ShardReady, id => {
    console.log(`[DISCORD] Shard ${id} ready.`);
});

client.on(Events.ShardDisconnect, (event, id) => {
    console.error(`[DISCORD] Shard ${id} disconnected. Code: ${event.code}`);
});

client.on(Events.ShardError, (error, id) => {
    console.error(`[DISCORD] Shard ${id} error: ${error.message}`);
});

client.on(Events.Error, error => {
    console.error("[DISCORD] Client error:", error.message);
});

client.on(Events.Warn, warning => {
    console.warn("[DISCORD] Warning:", warning);
});

// DISCORD LOGIN
const token = process.env.DISCORD_TOKEN;

if (!token || !token.trim()) {
    console.error("[LOGIN] DISCORD_TOKEN is missing.");
    process.exit(1);
}

console.log("[LOGIN] Token found.");
console.log("[LOGIN] Connecting to Discord...");

client.login(token.trim()).then(() => {
    console.log("[LOGIN] Login promise resolved.");
}).catch(error => {
    console.error("[LOGIN] Login failed:", error.message);
});

// STARTUP WATCHDOG
setTimeout(() => {
    if (!client.isReady()) {
        console.error("================================");
        console.error("[TIMEOUT] Discord bot did not become ready.");
        console.error(`[TIMEOUT] WebSocket status: ${client.ws.status}`);
        console.error("[TIMEOUT] Check Discord API connectivity.");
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
