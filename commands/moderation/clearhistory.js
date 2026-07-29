'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isServerAdmin } = require('../../utils/permissions');
const db = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clearhistory')
    .setDescription("Clear a member's moderation history.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((o) => o.setName('user').setDescription('Member whose history will be cleared').setRequired(true)),

  async execute(interaction) {
    if (!isServerAdmin(interaction.member)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'Only administrators can clear moderation history.')], ephemeral: true });
    }

    const target = interaction.options.getUser('user');
    const removed = await db.clearUserCases(interaction.guild.id, target.id);

    await interaction.reply({ embeds: [embeds.successEmbed('History Cleared', `Removed **${removed}** case(s) for ${target.tag}.`)], ephemeral: true });
  },
};
