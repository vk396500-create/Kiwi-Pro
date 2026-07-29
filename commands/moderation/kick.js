'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator, isProtected, botHasPermission } = require('../../utils/permissions');
const db = require('../../utils/database');
const moderationLog = require('../../utils/moderationLog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member from the server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption((o) => o.setName('user').setDescription('Member to kick').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason for the kick').setRequired(false)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'You do not have permission to kick members.')], ephemeral: true });
    }
    if (!botHasPermission(interaction.guild, PermissionFlagsBits.KickMembers)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Missing Permission', 'I need the **Kick Members** permission to do that.')], ephemeral: true });
    }

    const target = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const targetMember = interaction.guild.members.cache.get(target.id);

    if (!targetMember) return interaction.reply({ embeds: [embeds.errorEmbed('Member Not Found', 'That user is not in this server.')], ephemeral: true });
    if (isProtected(interaction.member, targetMember) || !targetMember.kickable) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Cannot Kick', 'You cannot kick this member due to role hierarchy.')], ephemeral: true });
    }

    await target.send({ embeds: [embeds.warningEmbed('You have been kicked', `**Server:** ${interaction.guild.name}\n**Reason:** ${reason}`)] }).catch(() => {});
    await targetMember.kick(reason);

    const entry = await moderationLog.recordCase(interaction.guild, {
      type: 'kick',
      userId: target.id,
      userTag: target.tag,
      moderatorId: interaction.user.id,
      moderatorTag: interaction.user.tag,
      reason,
    });

    await interaction.reply({ embeds: [embeds.successEmbed('Member Kicked', `${target.tag} has been kicked. (Case #${entry.id})\n**Reason:** ${reason}`)] });
  },
};
