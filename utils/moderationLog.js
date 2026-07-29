'use strict';

const embeds = require('./embeds');
const db = require('./database');
const logger = require('./logger');

/**
 * Records a moderation case (warn/timeout/kick/ban/etc) and posts it to the guild's log channel.
 * @param {import('discord.js').Guild} guild
 * @param {object} opts { type, userId, userTag, moderatorId, moderatorTag, reason, durationMs? }
 */
async function recordCase(guild, opts) {
  const settings = await db.getGuildSettings(guild.id);
  const entry = await db.addCase(guild.id, opts);

  if (settings.logChannelId) {
    const channel = guild.channels.cache.get(settings.logChannelId);
    if (channel && channel.isTextBased()) {
      const embed = embeds
        .brandEmbed()
        .setTitle(`${iconFor(opts.type)} ${capitalize(opts.type)} | Case #${entry.id}`)
        .addFields(
          { name: 'User', value: `${opts.userTag} (${opts.userId})`, inline: true },
          { name: 'Moderator', value: `${opts.moderatorTag} (${opts.moderatorId})`, inline: true },
          { name: 'Reason', value: opts.reason || 'No reason provided', inline: false },
        );
      if (opts.durationMs) {
        embed.addFields({ name: 'Duration', value: formatDuration(opts.durationMs), inline: true });
      }
      channel.send({ embeds: [embed] }).catch((err) => logger.error('Failed to send mod log:', err.message));
    }
  }

  return entry;
}

/** Generic audit-log style event (message delete/edit, joins, leaves, role/nickname changes, VC events). */
async function logAudit(guild, title, fields, color) {
  const settings = await db.getGuildSettings(guild.id);
  if (!settings.logChannelId) return;
  const channel = guild.channels.cache.get(settings.logChannelId);
  if (!channel || !channel.isTextBased()) return;

  const embed = embeds.brandEmbed().setTitle(title).addFields(fields);
  if (color) embed.setColor(color);
  channel.send({ embeds: [embed] }).catch((err) => logger.error('Failed to send audit log:', err.message));
}

function iconFor(type) {
  return { warn: '⚠️', timeout: '🔇', kick: '🚫', ban: '🔨', unban: '♻️', lock: '🔒', unlock: '🔓' }[type] || 'ℹ️';
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatDuration(ms) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes} minute(s)`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour(s)`;
  return `${Math.floor(hours / 24)} day(s)`;
}

module.exports = { recordCase, logAudit, formatDuration };
