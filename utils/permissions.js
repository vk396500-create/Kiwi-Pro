'use strict';

const { PermissionsBitField } = require('discord.js');

const OWNER_IDS = (process.env.OWNER_IDS || '')
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);

/** True if member is the bot owner (from OWNER_IDS env), the guild owner, or an Administrator. */
function isServerAdmin(member) {
  if (!member) return false;
  if (OWNER_IDS.includes(member.id)) return true;
  if (member.guild.ownerId === member.id) return true;
  return member.permissions.has(PermissionsBitField.Flags.Administrator);
}

/** True if member is an admin OR has Manage Server OR holds a role listed in settings.moderatorRoleIds. */
function isModerator(member, guildSettings) {
  if (isServerAdmin(member)) return true;
  if (member.permissions.has(PermissionsBitField.Flags.ManageGuild)) return true;
  const modRoles = guildSettings?.moderatorRoleIds || [];
  return member.roles.cache.some((role) => modRoles.includes(role.id));
}

/** Checks the bot's own permissions in a guild before attempting an action. */
function botHasPermission(guild, permissionFlag) {
  const me = guild.members.me;
  if (!me) return false;
  return me.permissions.has(permissionFlag);
}

/** True if a target member cannot be moderated by the acting member (role hierarchy / self / bot-higher check). */
function isProtected(actingMember, targetMember) {
  if (!targetMember) return false;
  if (targetMember.id === actingMember.id) return true;
  if (targetMember.guild.ownerId === targetMember.id) return true;
  if (actingMember.roles.highest.position <= targetMember.roles.highest.position && actingMember.id !== actingMember.guild.ownerId) {
    return true;
  }
  return false;
}

module.exports = { isServerAdmin, isModerator, botHasPermission, isProtected, OWNER_IDS };
