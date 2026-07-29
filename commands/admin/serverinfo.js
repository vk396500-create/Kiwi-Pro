'use strict';

const { SlashCommandBuilder, ChannelType } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator } = require('../../utils/permissions');
const db = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder().setName('serverinfo').setDescription('Show information about this server.'),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'This command is restricted to the server owner, administrators, and moderators.')], ephemeral: true });
    }

    const guild = interaction.guild;
    const textChannels = guild.channels.cache.filter((c) => c.type === ChannelType.GuildText).size;
    const voiceChannels = guild.channels.cache.filter((c) => c.type === ChannelType.GuildVoice).size;

    const embed = embeds
      .brandEmbed()
      .setTitle(`📊 ${guild.name}`)
      .setThumbnail(guild.iconURL({ size: 256 }))
      .addFields(
        { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true },
        { name: 'Members', value: `${guild.memberCount}`, inline: true },
        { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
        { name: 'Text Channels', value: `${textChannels}`, inline: true },
        { name: 'Voice Channels', value: `${voiceChannels}`, inline: true },
        { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
        { name: 'Boost Level', value: `Tier ${guild.premiumTier} (${guild.premiumSubscriptionCount} boosts)`, inline: true },
        { name: 'Verification Level', value: `${guild.verificationLevel}`, inline: true },
        { name: 'Server ID', value: guild.id, inline: true },
      );

    await interaction.reply({ embeds: [embed] });
  },
};
