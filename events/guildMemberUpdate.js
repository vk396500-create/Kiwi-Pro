'use strict';

const moderationLog = require('../utils/moderationLog');

module.exports = {
  name: 'guildMemberUpdate',
  async execute(oldMember, newMember) {
    if (oldMember.nickname !== newMember.nickname) {
      await moderationLog.logAudit(newMember.guild, '📝 Nickname Changed', [
        { name: 'User', value: `${newMember.user.tag} (${newMember.id})`, inline: true },
        { name: 'Before', value: oldMember.nickname || '*None*', inline: true },
        { name: 'After', value: newMember.nickname || '*None*', inline: true },
      ]);
    }

    const oldRoles = oldMember.roles.cache;
    const newRoles = newMember.roles.cache;
    const added = newRoles.filter((r) => !oldRoles.has(r.id));
    const removed = oldRoles.filter((r) => !newRoles.has(r.id));

    if (added.size || removed.size) {
      const fields = [{ name: 'User', value: `${newMember.user.tag} (${newMember.id})`, inline: true }];
      if (added.size) fields.push({ name: 'Roles Added', value: added.map((r) => r.toString()).join(', '), inline: true });
      if (removed.size) fields.push({ name: 'Roles Removed', value: removed.map((r) => r.toString()).join(', '), inline: true });
      await moderationLog.logAudit(newMember.guild, '🎭 Role Update', fields);
    }
  },
};
