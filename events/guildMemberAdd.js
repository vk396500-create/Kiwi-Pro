'use strict';

const { AttachmentBuilder } = require('discord.js');
const db = require('../utils/database');
const { buildWelcomeEmbed, buildRulesEmbeds } = require('../utils/rulesEmbed');
const moderationLog = require('../utils/moderationLog');
const logger = require('../utils/logger');

const raidTracker = new Map(); // guildId -> [timestamps]

module.exports = {
  name: 'guildMemberAdd',
  async execute(member) {
    const settings = await db.getGuildSettings(member.guild.id);

    // Anti-raid: too many joins in a short window triggers a lockdown alert
    if (settings.security?.antiRaid?.enabled) {
      const { joinThreshold, intervalMs } = settings.security.antiRaid;
      const now = Date.now();
      const joins = (raidTracker.get(member.guild.id) || []).filter((t) => now - t < intervalMs);
      joins.push(now);
      raidTracker.set(member.guild.id, joins);

      if (joins.length >= joinThreshold) {
        raidTracker.set(member.guild.id, []);
        await moderationLog.logAudit(
          member.guild,
          '🚨 Anti-Raid Triggered',
          [{ name: 'Detail', value: `${joins.length} members joined within ${Math.round(intervalMs / 1000)}s. Consider enabling verification or reviewing recent joins.`, inline: false }],
          0xed4245,
        );
      }
    }

    // 1. Auto role
    if (settings.autoRoleId) {
      const role = member.guild.roles.cache.get(settings.autoRoleId);
      if (role) await member.roles.add(role).catch((err) => logger.error('AutoRole failed:', err.message));
    }

    // 2/3/4. Welcome image card + welcome embed + rules embed
    if (settings.welcome?.enabled && settings.welcomeChannelId) {
      const channel = member.guild.channels.cache.get(settings.welcomeChannelId);
      if (channel && channel.isTextBased()) {
        const files = [];
        if (settings.welcome.sendImageCard) {
          // Lightweight "welcome card" built from the member's avatar (no external canvas dependency required).
          files.push(new AttachmentBuilder(member.user.displayAvatarURL({ size: 512, extension: 'png' })));
        }

        await channel.send({ content: `${member}`, embeds: [buildWelcomeEmbed(member)] }).catch(() => {});

        if (settings.welcome.sendRulesEmbed) {
          const rulesEmbeds = buildRulesEmbeds();
          await channel.send({ embeds: rulesEmbeds }).catch(() => {});
        }
      }
    }

    // Security: minimum account age + suspicious join alert
    const accountAgeDays = (Date.now() - member.user.createdTimestamp) / 86400000;
    const suspicious = accountAgeDays < (settings.security?.minAccountAgeDays ?? 3) || !member.user.avatar;

    if (suspicious && settings.logChannelId) {
      await moderationLog.logAudit(
        member.guild,
        '🚨 Join Alert',
        [
          { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
          { name: 'Account Age', value: `${accountAgeDays.toFixed(1)} day(s)`, inline: true },
          { name: 'Has Avatar', value: member.user.avatar ? 'Yes' : 'No', inline: true },
          { name: 'Reason', value: accountAgeDays < (settings.security?.minAccountAgeDays ?? 3) ? 'Account below minimum age' : 'No profile picture', inline: false },
        ],
        0xed4245,
      );
    }

    await moderationLog.logAudit(member.guild, '📥 Member Joined', [
      { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
      { name: 'Account Created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
    ]);
  },
};
