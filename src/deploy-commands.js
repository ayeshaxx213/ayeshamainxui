
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { REST, Routes } = require("discord.js");

async function deployCommands() {
    const token = (process.env.DISCORD_TOKEN || "").trim();
    const clientId = (process.env.CLIENT_ID || "").trim();
    const guildId = (process.env.GUILD_ID || "").trim();

    if (!token || !clientId || !guildId) {
        throw new Error(
            "Missing DISCORD_TOKEN, CLIENT_ID, or GUILD_ID."
        );
    }

    const commandsPath = path.join(__dirname, "commands");

    if (!fs.existsSync(commandsPath)) {
        throw new Error("Commands directory does not exist.");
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

    console.log(`[DEPLOY] Registering ${commands.length} commands...`);

    await rest.put(
        Routes.applicationGuildCommands(clientId, guildId),
        { body: commands }
    );

    console.log("[DEPLOY] Commands registered successfully.");
}

deployCommands().catch(error => {
    console.error("[DEPLOY] Failed:", error.message);
    process.exitCode = 1;
});
