'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator, botHasPermission } = require('../../utils/permissions');
const db = require('../../utils/database');
const moderationLog = require('../../utils/moderationLog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unlock')
    .setDescription('Unlock the current channel (or a specified channel).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addChannelOption((o) => o.setName('channel').setDescription('Channel to unlock').setRequired(false)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'You do not have permission to unlock channels.')], ephemeral: true });
    }
    if (!botHasPermission(interaction.guild, PermissionFlagsBits.ManageChannels)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Missing Permission', 'I need the **Manage Channels** permission to do that.')], ephemeral: true });
    }

    const channel = interaction.options.getChannel('channel') || interaction.channel;
    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: null });

    await moderationLog.recordCase(interaction.guild, {
      type: 'unlock',
      userId: channel.id,
      userTag: `#${channel.name}`,
      moderatorId: interaction.user.id,
      moderatorTag: interaction.user.tag,
      reason: 'Channel unlocked',
    });

    await interaction.reply({ embeds: [embeds.successEmbed('Channel Unlocked', `${channel} has been unlocked.`)] });
  },
};
