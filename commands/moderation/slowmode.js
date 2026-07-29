'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator, botHasPermission } = require('../../utils/permissions');
const db = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('Set slowmode for the current channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addIntegerOption((o) => o.setName('seconds').setDescription('Slowmode delay in seconds (0 to disable, max 21600)').setMinValue(0).setMaxValue(21600).setRequired(true)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'You do not have permission to set slowmode.')], ephemeral: true });
    }
    if (!botHasPermission(interaction.guild, PermissionFlagsBits.ManageChannels)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Missing Permission', 'I need the **Manage Channels** permission to do that.')], ephemeral: true });
    }

    const seconds = interaction.options.getInteger('seconds');
    await interaction.channel.setRateLimitPerUser(seconds);

    const message = seconds === 0 ? 'Slowmode has been disabled.' : `Slowmode set to **${seconds} second(s)**.`;
    await interaction.reply({ embeds: [embeds.successEmbed('Slowmode Updated', message)] });
  },
};
