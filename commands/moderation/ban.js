'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator, isProtected, botHasPermission } = require('../../utils/permissions');
const db = require('../../utils/database');
const moderationLog = require('../../utils/moderationLog');

function parseDuration(input) {
  if (!input) return null;
  const match = /^(\d+)(m|h|d|w)$/i.exec(input.trim());
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { m: 60000, h: 3600000, d: 86400000, w: 604800000 };
  return value * multipliers[unit];
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member from the server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((o) => o.setName('user').setDescription('Member to ban').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason for the ban').setRequired(false))
    .addStringOption((o) => o.setName('duration').setDescription('Temporary ban duration e.g. 1d, 1w (omit for permanent)').setRequired(false))
    .addIntegerOption((o) => o.setName('delete_days').setDescription('Days of messages to delete (0-7)').setMinValue(0).setMaxValue(7).setRequired(false)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'You do not have permission to ban members.')], ephemeral: true });
    }
    if (!botHasPermission(interaction.guild, PermissionFlagsBits.BanMembers)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Missing Permission', 'I need the **Ban Members** permission to do that.')], ephemeral: true });
    }

    const target = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const durationStr = interaction.options.getString('duration');
    const durationMs = parseDuration(durationStr);
    const deleteDays = interaction.options.getInteger('delete_days') ?? 0;

    const targetMember = interaction.guild.members.cache.get(target.id);
    if (targetMember) {
      if (isProtected(interaction.member, targetMember) || !targetMember.bannable) {
        return interaction.reply({ embeds: [embeds.errorEmbed('Cannot Ban', 'You cannot ban this member due to role hierarchy.')], ephemeral: true });
      }
      await target.send({ embeds: [embeds.errorEmbed('You have been banned', `**Server:** ${interaction.guild.name}\n**Reason:** ${reason}`)] }).catch(() => {});
    }

    await interaction.guild.members.ban(target.id, { deleteMessageSeconds: deleteDays * 86400, reason });

    const entry = await moderationLog.recordCase(interaction.guild, {
      type: 'ban',
      userId: target.id,
      userTag: target.tag,
      moderatorId: interaction.user.id,
      moderatorTag: interaction.user.tag,
      reason,
      durationMs: durationMs || undefined,
      expiresAt: durationMs ? Date.now() + durationMs : undefined,
    });

    if (durationMs) {
      interaction.client.tempBans = interaction.client.tempBans || [];
      interaction.client.tempBans.push({ guildId: interaction.guild.id, userId: target.id, expiresAt: Date.now() + durationMs });
    }

    const durationNote = durationStr ? ` for **${durationStr}**` : ' permanently';
    await interaction.reply({ embeds: [embeds.successEmbed('Member Banned', `${target.tag} has been banned${durationNote}. (Case #${entry.id})\n**Reason:** ${reason}`)] });
  },
};
