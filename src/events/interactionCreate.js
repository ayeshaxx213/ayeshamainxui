const { readBindings, writeBindings } = require("../../server/hwid-server");

module.exports = {
  name: "interactionCreate",
  async execute(interaction) {
    if (interaction.isChatInputCommand()) {
      const command = interaction.client.commands.get(interaction.commandName);
      if (!command) return;

      try {
        await command.execute(interaction);
      } catch (err) {
        console.error(err);
        const msg = { content: "There was an error running this command.", ephemeral: true };
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(msg);
        } else {
          await interaction.reply(msg);
        }
      }
      return;
    }

    if (interaction.isButton()) {
      const bindings = readBindings();
      const entry = Object.entries(bindings).find(
        ([, val]) => val.discordId === interaction.user.id
      );

      if (!entry) {
        return interaction.reply({
          content: "No key is linked to your Discord account yet. Use `/bindhwid` first.",
          ephemeral: true
        });
      }

      const [key, record] = entry;
      const serverUrl = (process.env.SERVER_URL || "https://your-service-name.onrender.com").replace(/\/$/, "");

      if (interaction.customId === "panel_get_loader") {
        const snippet = [
          "```lua",
          `local USERNAME = "${record.username}"`,
          `local KEY = "${key}"`,
          'local HWID = game:GetService("RbxAnalyticsService"):GetClientId()',
          'local HttpService = game:GetService("HttpService")',
          "",
          "local ok, response = pcall(function()",
          "    local req = (request or (syn and syn.request) or (http and http.request) or (fluxus and fluxus.request))",
          '    if not req then error("Executor does not support HTTP requests.") end',
          "    return req({",
          `        Url = "${serverUrl}/load/danffa",`,
          '        Method = "POST",',
          '        Headers = { ["Content-Type"] = "application/json" },',
          "        Body = HttpService:JSONEncode({ username = USERNAME, key = KEY, hwid = HWID })",
          "    })",
          "end)",
          "",
          'if not ok then error("[Loader] Could not reach server: " .. tostring(response)) end',
          "local data = HttpService:JSONDecode(response.Body)",
          "if not data.success then",
          '    if data.reason == "HWID mismatch" then',
          '        game:GetService("Players").LocalPlayer:Kick("Wrong device detected. Reset your HWID in Discord.")',
          "    end",
          '    error("[Loader] " .. (data.reason or "Unauthorized"))',
          "end",
          "loadstring(data.chunk)()",
          "```"
        ].join("\n");

        return interaction.reply({ content: snippet, ephemeral: true });
      }

      if (interaction.customId === "panel_reset_hwid") {
        record.hwid = null;
        bindings[key] = record;
        writeBindings(bindings);

        return interaction.reply({
          content: `HWID reset for key \`${key}\`. Your next execution will bind the new device.`,
          ephemeral: true
        });
      }

      if (interaction.customId === "panel_check_status") {
        return interaction.reply({
          content: `**Username:** ${record.username}
**Key:** \`${key}\`
**HWID Bound:** ${record.hwid ? "Yes" : "No (unbound)"}`,
          ephemeral: true
        });
      }
    }
  }
};
