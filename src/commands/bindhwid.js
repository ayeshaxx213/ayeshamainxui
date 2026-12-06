const { SlashCommandBuilder } = require("discord.js");
const { readBindings, writeBindings } = require("../../server/hwid-server");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bindhwid")
    .setDescription("Create or link a key and Roblox username to your Discord account")
    .addStringOption((opt) =>
      opt.setName("key").setDescription("License key").setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName("username").setDescription("Roblox username").setRequired(true)
    ),

  async execute(interaction) {
    const key = interaction.options.getString("key").trim();
    const username = interaction.options.getString("username").trim();
    const bindings = readBindings();

    if (bindings[key] && bindings[key].discordId && bindings[key].discordId !== interaction.user.id) {
      return interaction.reply({
        content: "That key is already linked to another Discord user.",
        ephemeral: true
      });
    }

    bindings[key] = {
      username,
      discordId: interaction.user.id,
      hwid: bindings[key]?.hwid || null,
      createdAt: bindings[key]?.createdAt || new Date().toISOString()
    };

    writeBindings(bindings);

    return interaction.reply({
      content: `Linked key \`${key}\` to Roblox user **${username}**. Run the loader once to lock your HWID.`,
      ephemeral: true
    });
  }
};
