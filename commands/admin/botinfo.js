'use strict';

const { SlashCommandBuilder, version: djsVersion } = require('discord.js');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder().setName('botinfo').setDescription('Show information about Kiwi Pro.'),

  async execute(interaction) {
    const client = interaction.client;
    const uptimeSec = Math.floor(client.uptime / 1000);
    const uptime = `${Math.floor(uptimeSec / 3600)}h ${Math.floor((uptimeSec % 3600) / 60)}m ${uptimeSec % 60}s`;

    const embed = embeds
      .brandEmbed()
      .setTitle('☘️ Kiwi Pro')
      .setThumbnail(client.user.displayAvatarURL())
      .setDescription('A professional moderation, security and welcome bot.')
      .addFields(
        { name: 'Servers', value: `${client.guilds.cache.size}`, inline: true },
        { name: 'Users', value: `${client.guilds.cache.reduce((a, g) => a + g.memberCount, 0)}`, inline: true },
        { name: 'Uptime', value: uptime, inline: true },
        { name: 'Discord.js', value: djsVersion, inline: true },
        { name: 'Node.js', value: process.version, inline: true },
        { name: 'Commands', value: `${client.commands.size}`, inline: true },
      );
    await interaction.reply({ embeds: [embed] });
  },
};
