'use strict';

const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder().setName('help').setDescription('Show all Kiwi Pro commands.'),

  async execute(interaction) {
    const embed = embeds
      .brandEmbed()
      .setTitle('☘️ Kiwi Pro — Command List')
      .setDescription('Here is everything Kiwi Pro can do for your server.')
      .addFields(
        {
          name: '🛡️ Moderation',
          value: '`/warn` `/timeout` `/kick` `/ban` `/purge` `/lock` `/unlock` `/slowmode` `/history` `/clearhistory` `/note`',
        },
        {
          name: '👑 Admin & Info',
          value: '`/setup` `/settings` `/serverinfo` `/userinfo` `/avatar` `/roleinfo` `/channelinfo` `/botinfo`',
        },
        {
          name: '🔒 Security & Automation',
          value: 'Auto-moderation, anti-raid, verification, and welcome messages are all configured via `/setup`.',
        },
      );
    await interaction.reply({ embeds: [embed] });
  },
};
