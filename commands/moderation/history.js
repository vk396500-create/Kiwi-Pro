'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator } = require('../../utils/permissions');
const db = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('history')
    .setDescription("View a member's moderation history.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('Member to look up').setRequired(true)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'You do not have permission to view moderation history.')], ephemeral: true });
    }

    const target = interaction.options.getUser('user');
    const cases = await db.getUserCases(interaction.guild.id, target.id);

    if (!cases.length) {
      return interaction.reply({ embeds: [embeds.infoEmbed('Moderation History', `${target.tag} has no moderation history.`)], ephemeral: true });
    }

    const lines = cases
      .slice(-15)
      .reverse()
      .map((c) => `**#${c.id}** • ${c.type.toUpperCase()} • <t:${Math.floor(c.createdAt / 1000)}:R>\n> ${c.reason || 'No reason provided'}`);

    const embed = embeds
      .brandEmbed()
      .setTitle(`📜 Moderation History — ${target.tag}`)
      .setDescription(lines.join('\n\n'))
      .setFooter({ text: `Showing latest ${Math.min(cases.length, 15)} of ${cases.length} case(s)` });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
