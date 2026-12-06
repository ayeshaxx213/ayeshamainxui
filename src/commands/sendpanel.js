const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { buildControlPanel } = require("../utils/panelBuilder");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sendpanel")
    .setDescription("Send the script access & HWID control panel to this channel")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const panel = buildControlPanel();
    await interaction.channel.send(panel);
    return interaction.reply({
      content: "Control panel sent.",
      ephemeral: true
    });
  }
};
