'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../../utils/database');
const embeds = require('../../utils/embeds');
const { isServerAdmin } = require('../../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('settings')
    .setDescription('View the current Kiwi Pro configuration for this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isServerAdmin(interaction.member)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'Only server administrators can view settings.')], ephemeral: true });
    }

    const s = await db.getGuildSettings(interaction.guild.id);
    const mention = (id) => (id ? `<#${id}>` : '*Not set*');
    const roleMention = (id) => (id ? `<@&${id}>` : '*Not set*');
    const listMention = (ids, type) => (ids?.length ? ids.map((id) => (type === 'role' ? `<@&${id}>` : `<#${id}>`)).join(', ') : '*None*');

    const embed = embeds
      .brandEmbed()
      .setTitle('⚙️ Kiwi Pro Settings')
      .addFields(
        { name: '👋 Welcome Channel', value: mention(s.welcomeChannelId), inline: true },
        { name: '🚪 Goodbye Channel', value: mention(s.goodbyeChannelId), inline: true },
        { name: '📋 Log Channel', value: mention(s.logChannelId), inline: true },
        { name: '✅ Verification Channel', value: mention(s.verificationChannelId), inline: true },
        { name: '🎭 Auto Role', value: roleMention(s.autoRoleId), inline: true },
        { name: '🛡️ Moderator Roles', value: listMention(s.moderatorRoleIds, 'role'), inline: true },
        { name: '🙈 Ignored Roles', value: listMention(s.ignoredRoleIds, 'role'), inline: false },
        { name: '🔕 Ignored Channels', value: listMention(s.ignoredChannelIds, 'channel'), inline: false },
        { name: '🚫 Bad Words', value: s.badWords?.length ? `${s.badWords.length} word(s) configured` : '*None*', inline: true },
        { name: '⏱️ Anti-Spam', value: s.autoMod.antiSpam.enabled ? `✅ ${s.autoMod.antiSpam.maxMessages} msgs / ${s.autoMod.antiSpam.intervalMs}ms → ${s.autoMod.antiSpam.action}` : '❌ Disabled', inline: false },
        { name: '🔗 Anti-Link', value: s.autoMod.antiLink.enabled ? `✅ Action: ${s.autoMod.antiLink.action}` : '❌ Disabled', inline: true },
        { name: '📨 Anti-Invite', value: s.autoMod.antiInvite.enabled ? `✅ Action: ${s.autoMod.antiInvite.action}` : '❌ Disabled', inline: true },
        { name: '📢 Anti-Mention-Spam', value: s.autoMod.antiMentionSpam.enabled ? `✅ Max ${s.autoMod.antiMentionSpam.maxMentions}` : '❌ Disabled', inline: true },
        { name: '🚨 Anti-Raid', value: s.security.antiRaid.enabled ? `✅ ${s.security.antiRaid.joinThreshold} joins / ${s.security.antiRaid.intervalMs}ms` : '❌ Disabled', inline: true },
        { name: '🔞 Min Account Age', value: `${s.security.minAccountAgeDays} day(s)`, inline: true },
        { name: '✅ Verification', value: s.security.verificationEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
      )
      .setFooter({ text: 'Use /setup to change any of these settings.' });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
