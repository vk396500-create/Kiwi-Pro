'use strict';

const { SlashCommandBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator } = require('../../utils/permissions');
const db = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('channelinfo')
    .setDescription('Show information about a channel.')
    .addChannelOption((opt) => opt.setName('channel').setDescription('The channel to look up').setRequired(false)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'This command is restricted to the server owner, administrators, and moderators.')], ephemeral: true });
    }

    const channel = interaction.options.getChannel('channel') || interaction.channel;
    const embed = embeds
      .brandEmbed()
      .setTitle(`📺 #${channel.name}`)
      .addFields(
        { name: 'Channel ID', value: channel.id, inline: true },
        { name: 'Type', value: `${channel.type}`, inline: true },
        { name: 'Created', value: `<t:${Math.floor(channel.createdTimestamp / 1000)}:R>`, inline: true },
        { name: 'NSFW', value: channel.nsfw ? 'Yes' : 'No', inline: true },
        { name: 'Position', value: `${channel.position ?? 'N/A'}`, inline: true },
      );
    await interaction.reply({ embeds: [embed] });
  },
};
