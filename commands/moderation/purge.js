'use strict';

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embeds');
const { isModerator, botHasPermission } = require('../../utils/permissions');
const db = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Bulk delete messages in this channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((o) => o.setName('amount').setDescription('Number of messages to delete (1-100)').setMinValue(1).setMaxValue(100).setRequired(true))
    .addUserOption((o) => o.setName('user').setDescription('Only delete messages from this user').setRequired(false)),

  async execute(interaction) {
    const settings = await db.getGuildSettings(interaction.guild.id);
    if (!isModerator(interaction.member, settings)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'You do not have permission to purge messages.')], ephemeral: true });
    }
    if (!botHasPermission(interaction.guild, PermissionFlagsBits.ManageMessages)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Missing Permission', 'I need the **Manage Messages** permission to do that.')], ephemeral: true });
    }

    await interaction.deferReply({ ephemeral: true });

    const amount = interaction.options.getInteger('amount');
    const user = interaction.options.getUser('user');

    const messages = await interaction.channel.messages.fetch({ limit: 100 });
    const filtered = (user ? messages.filter((m) => m.author.id === user.id) : messages).first(amount);
    const deleted = await interaction.channel.bulkDelete(filtered, true).catch(() => null);

    if (!deleted) {
      return interaction.editReply({ embeds: [embeds.errorEmbed('Purge Failed', 'Messages older than 14 days cannot be bulk deleted.')] });
    }

    await interaction.editReply({ embeds: [embeds.successEmbed('Messages Purged', `Deleted **${deleted.size}** message(s)${user ? ` from ${user.tag}` : ''}.`)] });
  },
};
