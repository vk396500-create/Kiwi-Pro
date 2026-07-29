'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator } = require('../../utils/permissions');
const db = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('note')
    .setDescription('Manage private moderator notes on a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a private note to a member')
        .addUserOption((o) => o.setName('user').setDescription('Member').setRequired(true))
        .addStringOption((o) => o.setName('text').setDescription('Note content').setRequired(true)),
    )
    .addSubcommand((sub) =>
      sub.setName('view').setDescription("View a member's notes").addUserOption((o) => o.setName('user').setDescription('Member').setRequired(true)),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove a note by ID')
        .addUserOption((o) => o.setName('user').setDescription('Member').setRequired(true))
        .addIntegerOption((o) => o.setName('id').setDescription('Note ID').setRequired(true)),
    ),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'You do not have permission to manage moderator notes.')], ephemeral: true });
    }

    const sub = interaction.options.getSubcommand();
    const target = interaction.options.getUser('user');

    if (sub === 'add') {
      const text = interaction.options.getString('text');
      const entry = await db.addNote(interaction.guild.id, target.id, { text, moderatorId: interaction.user.id });
      return interaction.reply({ embeds: [embeds.successEmbed('Note Added', `Note **#${entry.id}** added for ${target.tag}.`)], ephemeral: true });
    }

    if (sub === 'view') {
      const notes = await db.getNotes(interaction.guild.id, target.id);
      if (!notes.length) return interaction.reply({ embeds: [embeds.infoEmbed('Moderator Notes', `No notes found for ${target.tag}.`)], ephemeral: true });
      const lines = notes.map((n) => `**#${n.id}** by <@${n.moderatorId}> • <t:${Math.floor(n.createdAt / 1000)}:R>\n> ${n.note}`);
      return interaction.reply({ embeds: [embeds.brandEmbed().setTitle(`📝 Notes — ${target.tag}`).setDescription(lines.join('\n\n'))], ephemeral: true });
    }

    if (sub === 'remove') {
      const id = interaction.options.getInteger('id');
      const removed = await db.removeNote(interaction.guild.id, target.id, id);
      if (!removed) return interaction.reply({ embeds: [embeds.errorEmbed('Note Not Found', `No note with ID **#${id}** exists for ${target.tag}.`)], ephemeral: true });
      return interaction.reply({ embeds: [embeds.successEmbed('Note Removed', `Note **#${id}** has been removed.`)], ephemeral: true });
    }
  },
};
