
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { REST, Routes } = require("discord.js");

async function deployCommands() {
    const token = (
        process.env.DISCORD_TOKEN ||
        process.env.BOT_TOKEN ||
        ""
    ).trim();

    const clientId = (process.env.CLIENT_ID || "").trim();
    const guildId = (process.env.GUILD_ID || "").trim();

    if (!token || !clientId || !guildId) {
        console.error("[DEPLOY] Missing environment variables.");
        console.error("[DEPLOY] Required: DISCORD_TOKEN or BOT_TOKEN, CLIENT_ID, GUILD_ID.");
        process.exitCode = 1;
        return;
    }

    const commandsPath = path.join(__dirname, "commands");

    if (!fs.existsSync(commandsPath)) {
        throw new Error("Commands folder was not found.");
    }

    const files = fs.readdirSync(commandsPath)
        .filter(file => file.endsWith(".js"));

    const commands = [];

    for (const file of files) {
        const command = require(path.join(commandsPath, file));

        if (!command.data || typeof command.data.toJSON !== "function") {
            throw new Error(`Invalid command file: ${file}`);
        }

        commands.push(command.data.toJSON());
    }

    const rest = new REST({ version: "10" }).setToken(token);

    console.log(`[DEPLOY] Deploying ${commands.length} commands...`);

    await rest.put(
        Routes.applicationGuildCommands(clientId, guildId),
        { body: commands }
    );

    console.log("[DEPLOY] Slash commands deployed successfully.");
}

deployCommands().catch(error => {
    console.error("[DEPLOY] Failed:", error);
    process.exitCode = 1;
});
