'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator, isProtected, botHasPermission } = require('../../utils/permissions');
const db = require('../../utils/database');
const moderationLog = require('../../utils/moderationLog');

function parseDuration(input) {
  const match = /^(\d+)(s|m|h|d)$/i.exec(input.trim());
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return value * multipliers[unit];
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Timeout (mute) a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('Member to timeout').setRequired(true))
    .addStringOption((o) => o.setName('duration').setDescription('e.g. 10m, 1h, 1d (max 28d)').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason for the timeout').setRequired(false)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'You do not have permission to timeout members.')], ephemeral: true });
    }
    if (!botHasPermission(interaction.guild, PermissionFlagsBits.ModerateMembers)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Missing Permission', 'I need the **Moderate Members** permission to do that.')], ephemeral: true });
    }

    const target = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const durationStr = interaction.options.getString('duration');
    const durationMs = parseDuration(durationStr);

    if (!durationMs || durationMs > 28 * 86400000) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Invalid Duration', 'Use a format like `10m`, `1h`, or `1d` (max 28 days).')], ephemeral: true });
    }

    const targetMember = interaction.guild.members.cache.get(target.id);
    if (!targetMember) return interaction.reply({ embeds: [embeds.errorEmbed('Member Not Found', 'That user is not in this server.')], ephemeral: true });
    if (isProtected(interaction.member, targetMember) || !targetMember.moderatable) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Cannot Timeout', 'You cannot timeout this member due to role hierarchy.')], ephemeral: true });
    }

    await targetMember.timeout(durationMs, reason);

    const entry = await moderationLog.recordCase(interaction.guild, {
      type: 'timeout',
      userId: target.id,
      userTag: target.tag,
      moderatorId: interaction.user.id,
      moderatorTag: interaction.user.tag,
      reason,
      durationMs,
    });

    await interaction.reply({ embeds: [embeds.successEmbed('Member Timed Out', `${target} has been timed out for **${durationStr}**. (Case #${entry.id})\n**Reason:** ${reason}`)] });
  },
};
