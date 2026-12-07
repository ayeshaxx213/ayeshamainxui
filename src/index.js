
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

let loginResolved = false;
let loginRejected = false;
let loginStarted = false;

function loadCommands() {
    const folder = path.join(__dirname, "commands");

    if (!fs.existsSync(folder)) {
        console.error("[COMMAND] Folder missing:", folder);
        return;
    }

    const files = fs.readdirSync(folder)
        .filter(file => file.endsWith(".js"));

    for (const file of files) {
        try {
            const command = require(path.join(folder, file));

            if (!command.data || !command.execute) {
                console.warn(`[COMMAND] Skipped invalid file: ${file}`);
                continue;
            }

            client.commands.set(command.data.name, command);
            console.log(`[COMMAND] Loaded: ${command.data.name}`);
        } catch (error) {
            console.error(`[COMMAND] Failed: ${file}`, error);
        }
    }

    console.log(`[COMMAND] Total: ${client.commands.size}`);
}

function loadEvents() {
    const folder = path.join(__dirname, "events");

    if (!fs.existsSync(folder)) {
        console.error("[EVENT] Folder missing:", folder);
        return;
    }

    const files = fs.readdirSync(folder)
        .filter(file => file.endsWith(".js"));

    for (const file of files) {
        try {
            const event = require(path.join(folder, file));

            if (!event.name || !event.execute) {
                console.warn(`[EVENT] Skipped invalid file: ${file}`);
                continue;
            }

            if (event.once) {
                client.once(event.name, (...args) => {
                    event.execute(...args, client);
                });
            } else {
                client.on(event.name, (...args) => {
                    event.execute(...args, client);
                });
            }

            console.log(`[EVENT] Loaded: ${event.name}`);
        } catch (error) {
            console.error(`[EVENT] Failed: ${file}`, error);
        }
    }

    console.log(`[EVENT] Total: ${files.length}`);
}

function startHttpServer() {
    const port = Number(process.env.PORT) || 3000;

    try {
        const server = createServer();

        server.on("error", error => {
            console.error("[HTTP] Server error:", error);
        });

        server.listen(port, "0.0.0.0", () => {
            console.log(`[HTTP] HWID server listening on ${port}`);
        });

        return server;
    } catch (error) {
        console.error("[HTTP] Failed to start:", error);
        return null;
    }
}

function reportConnection() {
    console.log("");
    console.log("========== CONNECTION REPORT ==========");
    console.log("Bot ready:", client.isReady());
    console.log("Login resolved:", loginResolved);
    console.log("Login rejected:", loginRejected);
    console.log("Login started:", loginStarted);
    console.log("WebSocket status:", client.ws.status);
    console.log("WebSocket ping:", client.ws.ping);
    console.log("=======================================");
    console.log("");
}

client.on(Events.ClientReady, readyClient => {
    console.log(`[DISCORD] Connected as ${readyClient.user.tag}`);
});

client.on("shardConnecting", id => {
    console.log(`[GATEWAY] Shard ${id} connecting...`);
});

client.on("shardReady", id => {
    console.log(`[GATEWAY] Shard ${id} ready.`);
});

client.on("shardDisconnect", (event, id) => {
    console.error(`[GATEWAY] Shard ${id} disconnected.`, {
        code: event.code,
        reason: event.reason
    });
});

client.on("shardReconnecting", id => {
    console.log(`[GATEWAY] Shard ${id} reconnecting...`);
});

client.on("shardError", (error, id) => {
    console.error(`[GATEWAY] Shard ${id} error:`, error);
});

client.on("error", error => {
    console.error("[DISCORD] Client error:", error);
});

client.on("warn", warning => {
    console.warn("[DISCORD] Warning:", warning);
});

process.on("unhandledRejection", error => {
    console.error("[PROCESS] Unhandled rejection:", error);
});

process.on("uncaughtException", error => {
    console.error("[PROCESS] Uncaught exception:", error);
});

async function main() {
    const token = process.env.DISCORD_TOKEN || process.env.BOT_TOKEN;

    if (!token || !token.trim()) {
        console.error("[LOGIN] Missing Discord token environment variable.");
        console.error("[LOGIN] Set DISCORD_TOKEN in Render Environment.");
        process.exitCode = 1;
        return;
    }

    loadCommands();
    loadEvents();
    startHttpServer();

    console.log("[LOGIN] Token found.");
    console.log("[LOGIN] Starting Discord login...");

    loginStarted = true;

    client.login(token.trim())
        .then(() => {
            loginResolved = true;
            console.log("[LOGIN] Login promise resolved.");
            reportConnection();
        })
        .catch(error => {
            loginRejected = true;
            console.error("[LOGIN] Login failed:", error);
            reportConnection();
        });

    setTimeout(reportConnection, 30000);
    setTimeout(reportConnection, 60000);
    setTimeout(reportConnection, 120000);
}

main().catch(error => {
    console.error("[FATAL] Startup failed:", error);
});
