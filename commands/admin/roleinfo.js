'use strict';

const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator } = require('../../utils/permissions');
const db = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('roleinfo')
    .setDescription('Show information about a role.')
    .addRoleOption((opt) => opt.setName('role').setDescription('The role to look up').setRequired(true)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'This command is restricted to the server owner, administrators, and moderators.')], ephemeral: true });
    }

    const role = interaction.options.getRole('role');
    const embed = embeds
      .brandEmbed()
      .setTitle(`🎭 ${role.name}`)
      .setColor(role.color || embeds.brandEmbed().data.color)
      .addFields(
        { name: 'Role ID', value: role.id, inline: true },
        { name: 'Color', value: role.hexColor, inline: true },
        { name: 'Position', value: `${role.position}`, inline: true },
        { name: 'Mentionable', value: role.mentionable ? 'Yes' : 'No', inline: true },
        { name: 'Hoisted', value: role.hoist ? 'Yes' : 'No', inline: true },
        { name: 'Members', value: `${role.members.size}`, inline: true },
        { name: 'Created', value: `<t:${Math.floor(role.createdTimestamp / 1000)}:R>`, inline: true },
      );
    await interaction.reply({ embeds: [embed] });
  },
};
