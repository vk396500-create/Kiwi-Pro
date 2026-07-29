'use strict';

const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('avatar')
    .setDescription("Show a member's avatar.")
    .addUserOption((opt) => opt.setName('user').setDescription('The member to look up').setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getUser('user') || interaction.user;
    const embed = embeds
      .brandEmbed()
      .setTitle(`🖼️ ${target.tag}'s Avatar`)
      .setImage(target.displayAvatarURL({ size: 1024 }));
    await interaction.reply({ embeds: [embed] });
  },
};
