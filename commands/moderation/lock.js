'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator, botHasPermission } = require('../../utils/permissions');
const db = require('../../utils/database');
const moderationLog = require('../../utils/moderationLog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('lock')
    .setDescription('Lock the current channel (or a specified channel).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addChannelOption((o) => o.setName('channel').setDescription('Channel to lock').setRequired(false))
    .addStringOption((o) => o.setName('reason').setDescription('Reason for locking').setRequired(false)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'You do not have permission to lock channels.')], ephemeral: true });
    }
    if (!botHasPermission(interaction.guild, PermissionFlagsBits.ManageChannels)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Missing Permission', 'I need the **Manage Channels** permission to do that.')], ephemeral: true });
    }

    const channel = interaction.options.getChannel('channel') || interaction.channel;
    const reason = interaction.options.getString('reason') || 'No reason provided';

    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false }, { reason });

    await moderationLog.recordCase(interaction.guild, {
      type: 'lock',
      userId: channel.id,
      userTag: `#${channel.name}`,
      moderatorId: interaction.user.id,
      moderatorTag: interaction.user.tag,
      reason,
    });

    await interaction.reply({ embeds: [embeds.successEmbed('Channel Locked', `${channel} has been locked.\n**Reason:** ${reason}`)] });
  },
};
