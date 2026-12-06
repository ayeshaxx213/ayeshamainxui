const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

function buildControlPanel() {
  const embed = new EmbedBuilder()
    .setTitle("Script Access & HWID Panel")
    .setDescription(
      "Use the buttons below to bind your key/username, reset your HWID, or get your loader script."
    )
    .setColor(0xffb6c1)
    .addFields(
      { name: "Get Loader", value: "Receive your personalized loader snippet.", inline: true },
      { name: "Reset HWID", value: "Unbind your current device HWID.", inline: true },
      { name: "Check Status", value: "View your key and HWID binding status.", inline: true }
    );

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("panel_get_loader")
      .setLabel("Get Loader")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId("panel_reset_hwid")
      .setLabel("Reset HWID")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("panel_check_status")
      .setLabel("Check Status")
      .setStyle(ButtonStyle.Success)
  );

  return { embeds: [embed], components: [row] };
}

module.exports = { buildControlPanel };
