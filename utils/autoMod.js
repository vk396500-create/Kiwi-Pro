'use strict';

const { PermissionsBitField } = require('discord.js');
const db = require('./database');
const embeds = require('./embeds');
const moderationLog = require('./moderationLog');
const logger = require('./logger');

const INVITE_REGEX = /(discord\.gg|discord(?:app)?\.com\/invite)\/[a-zA-Z0-9-]+/i;
const LINK_REGEX = /(https?:\/\/[^\s]+)/gi;
const KNOWN_SCAM_PATTERNS = [
  /discord-?nitro\.[a-z]{2,}/i,
  /steamcommunlty/i,
  /free-?nitro/i,
  /dlscord\.gg/i,
];

// in-memory trackers (per-process; fine for a single Railway instance)
const spamTracker = new Map(); // key: guildId:userId -> [timestamps]
const repeatTracker = new Map(); // key: guildId:userId -> { lastContent, count }

function bump(map, key, value) {
  map.set(key, value);
}

/** Runs all enabled automod checks against a message. Returns true if the message was actioned (deleted/etc). */
async function runAutoMod(message) {
  if (!message.guild || message.author.bot) return false;
  const settings = await db.getGuildSettings(message.guild.id);
  if (!settings.autoMod?.enabled) return false;
  if (settings.ignoredChannelIds.includes(message.channel.id)) return false;

  const member = message.member;
  if (member && member.roles.cache.some((r) => settings.ignoredRoleIds.includes(r.id))) return false;
  if (member && member.permissions.has(PermissionsBitField.Flags.ManageMessages)) return false;

  const rules = settings.autoMod;
  const content = message.content || '';

  // Bad word filter
  if (settings.badWords?.length) {
    const lower = content.toLowerCase();
    const hit = settings.badWords.find((word) => word && lower.includes(word.toLowerCase()));
    if (hit) return actOn(message, settings, 'Bad word filter', 'delete');
  }

  // Scam / phishing link filter
  if (rules.scamLinkFilter?.enabled && KNOWN_SCAM_PATTERNS.some((p) => p.test(content))) {
    return actOn(message, settings, 'Scam/phishing link detected', rules.scamLinkFilter.action);
  }

  // Anti invite
  if (rules.antiInvite?.enabled && INVITE_REGEX.test(content)) {
    return actOn(message, settings, 'Discord invite link', rules.antiInvite.action);
  }

  // Anti link (general)
  if (rules.antiLink?.enabled && LINK_REGEX.test(content) && !INVITE_REGEX.test(content)) {
    return actOn(message, settings, 'Unapproved link', rules.antiLink.action);
  }

  // Anti mention spam
  if (rules.antiMentionSpam?.enabled) {
    const mentionCount = message.mentions.users.size + message.mentions.roles.size;
    if (mentionCount >= rules.antiMentionSpam.maxMentions) {
      return actOn(message, settings, 'Mention spam', rules.antiMentionSpam.action, rules.antiMentionSpam.durationMs);
    }
  }

  // Anti caps
  if (rules.antiCaps?.enabled && content.length >= rules.antiCaps.minLength) {
    const letters = content.replace(/[^a-zA-Z]/g, '');
    if (letters.length > 0) {
      const caps = letters.replace(/[^A-Z]/g, '').length;
      if ((caps / letters.length) * 100 >= rules.antiCaps.percentThreshold) {
        return actOn(message, settings, 'Excessive caps', rules.antiCaps.action);
      }
    }
  }

  // Anti emoji spam
  if (rules.antiEmojiSpam?.enabled) {
    const emojiMatches = content.match(/<a?:\w+:\d+>|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || [];
    if (emojiMatches.length >= rules.antiEmojiSpam.maxEmojis) {
      return actOn(message, settings, 'Emoji spam', rules.antiEmojiSpam.action);
    }
  }

  // Repeated identical messages
  if (rules.antiRepeatedMessage?.enabled && content.trim()) {
    const key = `${message.guild.id}:${message.author.id}`;
    const prev = repeatTracker.get(key);
    if (prev && prev.lastContent === content) {
      prev.count += 1;
    } else {
      bump(repeatTracker, key, { lastContent: content, count: 1 });
    }
    const tracked = repeatTracker.get(key);
    if (tracked.count >= rules.antiRepeatedMessage.maxRepeats) {
      tracked.count = 0;
      return actOn(message, settings, 'Repeated identical messages', rules.antiRepeatedMessage.action);
    }
  }

  // Anti spam (message rate)
  if (rules.antiSpam?.enabled) {
    const key = `${message.guild.id}:${message.author.id}`;
    const now = Date.now();
    const timestamps = (spamTracker.get(key) || []).filter((t) => now - t < rules.antiSpam.intervalMs);
    timestamps.push(now);
    bump(spamTracker, key, timestamps);
    if (timestamps.length >= rules.antiSpam.maxMessages) {
      bump(spamTracker, key, []);
      return actOn(message, settings, 'Message spam', rules.antiSpam.action, rules.antiSpam.durationMs);
    }
  }

  return false;
}

async function actOn(message, settings, reasonLabel, action, durationMs) {
  try {
    if (message.deletable) await message.delete().catch(() => {});
  } catch (err) {
    logger.error('AutoMod delete failed:', err.message);
  }

  const warnEmbed = embeds.warningEmbed('Auto-Moderation', `${message.author}, your message was removed.\n**Reason:** ${reasonLabel}`);
  message.channel.send({ embeds: [warnEmbed] }).then((m) => setTimeout(() => m.delete().catch(() => {}), 8000)).catch(() => {});

  if (action === 'timeout' && message.member?.moderatable) {
    await message.member.timeout(durationMs || 300000, `AutoMod: ${reasonLabel}`).catch(() => {});
  } else if (action === 'kick' && message.member?.kickable) {
    await message.member.kick(`AutoMod: ${reasonLabel}`).catch(() => {});
  } else if (action === 'ban' && message.member?.bannable) {
    await message.member.ban({ reason: `AutoMod: ${reasonLabel}` }).catch(() => {});
  }

  if (action !== 'delete') {
    await moderationLog.recordCase(message.guild, {
      type: action === 'timeout' ? 'timeout' : action,
      userId: message.author.id,
      userTag: message.author.tag,
      moderatorId: message.client.user.id,
      moderatorTag: `${message.client.user.tag} (AutoMod)`,
      reason: reasonLabel,
      durationMs: action === 'timeout' ? durationMs : undefined,
    });
  } else {
    await moderationLog.logAudit(message.guild, '🧹 Auto-Moderation: Message Deleted', [
      { name: 'User', value: `${message.author.tag} (${message.author.id})`, inline: true },
      { name: 'Channel', value: `${message.channel}`, inline: true },
      { name: 'Reason', value: reasonLabel, inline: false },
    ]);
  }

  return true;
}

module.exports = { runAutoMod };
