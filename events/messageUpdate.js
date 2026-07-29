'use strict';

const moderationLog = require('../utils/moderationLog');

module.exports = {
  name: 'messageUpdate',
  async execute(oldMessage, newMessage) {
    if (!newMessage.guild || newMessage.author?.bot) return;
    if (oldMessage.content === newMessage.content) return;
    await moderationLog.logAudit(newMessage.guild, '✏️ Message Edited', [
      { name: 'Author', value: `${newMessage.author.tag} (${newMessage.author.id})`, inline: true },
      { name: 'Channel', value: `${newMessage.channel}`, inline: true },
      { name: 'Before', value: oldMessage.content ? oldMessage.content.slice(0, 500) : '*Unknown*', inline: false },
      { name: 'After', value: newMessage.content ? newMessage.content.slice(0, 500) : '*Unknown*', inline: false },
    ]);
  },
};
