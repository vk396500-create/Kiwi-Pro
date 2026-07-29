'use strict';

const db = require('../utils/database');
const embeds = require('../utils/embeds');
const moderationLog = require('../utils/moderationLog');

module.exports = {
  name: 'guildMemberRemove',
  async execute(member) {
    const settings = await db.getGuildSettings(member.guild.id);

    if (settings.goodbyeChannelId) {
      const channel = member.guild.channels.cache.get(settings.goodbyeChannelId);
      if (channel && channel.isTextBased()) {
        const embed = embeds
          .brandEmbed()
          .setTitle('👋 Goodbye')
          .setDescription(`**${member.user.tag}** has left the server. We now have **${member.guild.memberCount}** members.`)
          .setThumbnail(member.user.displayAvatarURL({ size: 256 }));
        channel.send({ embeds: [embed] }).catch(() => {});
      }
    }

    await moderationLog.logAudit(member.guild, '📤 Member Left', [
      { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
    ]);
  },
};
