'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator, isProtected } = require('../../utils/permissions');
const db = require('../../utils/database');
const moderationLog = require('../../utils/moderationLog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('Member to warn').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason for the warning').setRequired(true)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'You do not have permission to warn members.')], ephemeral: true });
    }

    const target = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason');
    const targetMember = interaction.guild.members.cache.get(target.id);

    if (targetMember && isProtected(interaction.member, targetMember)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Cannot Warn', 'You cannot warn this member due to role hierarchy.')], ephemeral: true });
    }

    const entry = await moderationLog.recordCase(interaction.guild, {
      type: 'warn',
      userId: target.id,
      userTag: target.tag,
      moderatorId: interaction.user.id,
      moderatorTag: interaction.user.tag,
      reason,
    });

    await target.send({ embeds: [embeds.warningEmbed('You have been warned', `**Server:** ${interaction.guild.name}\n**Reason:** ${reason}`)] }).catch(() => {});

    await interaction.reply({ embeds: [embeds.successEmbed('Member Warned', `${target} has been warned. (Case #${entry.id})\n**Reason:** ${reason}`)] });
  },
};
