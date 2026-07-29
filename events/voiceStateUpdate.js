'use strict';

const moderationLog = require('../utils/moderationLog');

module.exports = {
  name: 'voiceStateUpdate',
  async execute(oldState, newState) {
    const member = newState.member || oldState.member;
    if (!member) return;

    if (!oldState.channelId && newState.channelId) {
      await moderationLog.logAudit(newState.guild, '🔊 Voice Channel Joined', [
        { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
        { name: 'Channel', value: `${newState.channel}`, inline: true },
      ]);
    } else if (oldState.channelId && !newState.channelId) {
      await moderationLog.logAudit(newState.guild, '🔇 Voice Channel Left', [
        { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
        { name: 'Channel', value: `${oldState.channel}`, inline: true },
      ]);
    } else if (oldState.channelId !== newState.channelId) {
      await moderationLog.logAudit(newState.guild, '🔀 Voice Channel Switched', [
        { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
        { name: 'From', value: `${oldState.channel}`, inline: true },
        { name: 'To', value: `${newState.channel}`, inline: true },
      ]);
    }
  },
};
