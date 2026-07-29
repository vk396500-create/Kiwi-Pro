'use strict';

const moderationLog = require('../utils/moderationLog');

module.exports = {
  name: 'messageDelete',
  async execute(message) {
    if (!message.guild || message.author?.bot) return;
    await moderationLog.logAudit(message.guild, '🗑️ Message Deleted', [
      { name: 'Author', value: message.author ? `${message.author.tag} (${message.author.id})` : 'Unknown', inline: true },
      { name: 'Channel', value: `${message.channel}`, inline: true },
      { name: 'Content', value: message.content ? message.content.slice(0, 1000) : '*No cached content*', inline: false },
    ]);
  },
};
