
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

for (const file of fs.readdirSync(commandsPath).filter(f => f.endsWith(".js"))) {
    try {
        const command = require(path.join(commandsPath, file));

        if (!command.data || !command.execute) {
            console.error(`[COMMAND] Invalid: ${file}`);
            continue;
        }

        client.commands.set(command.data.name, command);
        console.log(`[COMMAND] Loaded: ${command.data.name}`);
    } catch (error) {
        console.error(`[COMMAND] Error in ${file}:`, error.message);
    }
}

console.log(`[COMMAND] Total: ${client.commands.size}`);

// LOAD EVENTS
const eventsPath = path.join(__dirname, "events");

for (const file of fs.readdirSync(eventsPath).filter(f => f.endsWith(".js"))) {
    try {
        const event = require(path.join(eventsPath, file));

        if (!event.name || typeof event.execute !== "function") {
            console.error(`[EVENT] Invalid: ${file}`);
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
        console.error(`[EVENT] Error in ${file}:`, error.message);
    }
}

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
    console.error("[HTTP] Failed:", error);
    process.exit(1);
}

// DISCORD CONNECTION EVENTS
client.once(Events.ClientReady, readyClient => {
    console.log("================================");
    console.log("[READY] AYESHA MAIN IS ONLINE!");
    console.log(`[READY] Account: ${readyClient.user.tag}`);
    console.log(`[READY] ID: ${readyClient.user.id}`);
    console.log("================================");
});

client.on(Events.ShardConnecting, id => {
    console.log(`[DISCORD] Shard ${id} connecting...`);
});

client.on(Events.ShardReady, id => {
    console.log(`[DISCORD] Shard ${id} connected.`);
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

// LOGIN
const token = process.env.DISCORD_TOKEN;

if (!token || !token.trim()) {
    console.error("[LOGIN] DISCORD_TOKEN is missing.");
    process.exit(1);
}

console.log("[LOGIN] Token found.");
console.log("[LOGIN] Connecting to Discord Gateway...");

client.login(token.trim()).catch(error => {
    console.error("[LOGIN] Login failed:", error.message);
    process.exitCode = 1;
});

// CONNECTION WATCHDOG
setTimeout(() => {
    if (!client.isReady()) {
        console.error("================================");
        console.error("[TIMEOUT] Discord bot is still NOT online.");
        console.error("[TIMEOUT] Check the connection errors above.");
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
