'use strict';

const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  RoleSelectMenuBuilder,
  ChannelType,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');
const db = require('../../utils/database');
const embeds = require('../../utils/embeds');
const { isServerAdmin } = require('../../utils/permissions');

const MENU_ID = 'setup:menu';

function mainMenu() {
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(MENU_ID)
      .setPlaceholder('Choose what to configure...')
      .addOptions(
        { label: 'Welcome Channel', value: 'welcomeChannelId', emoji: '👋' },
        { label: 'Goodbye Channel', value: 'goodbyeChannelId', emoji: '🚪' },
        { label: 'Log Channel', value: 'logChannelId', emoji: '📋' },
        { label: 'Verification Channel', value: 'verificationChannelId', emoji: '✅' },
        { label: 'Auto Role', value: 'autoRoleId', emoji: '🎭' },
        { label: 'Moderator Roles', value: 'moderatorRoleIds', emoji: '🛡️' },
        { label: 'Ignored Roles', value: 'ignoredRoleIds', emoji: '🙈' },
        { label: 'Ignored Channels', value: 'ignoredChannelIds', emoji: '🔕' },
        { label: 'Bad Words List', value: 'badWords', emoji: '🚫' },
        { label: 'Anti-Spam Settings', value: 'antiSpam', emoji: '⏱️' },
        { label: 'Anti-Link Settings', value: 'antiLink', emoji: '🔗' },
        { label: 'Anti-Raid Settings', value: 'antiRaid', emoji: '🚨' },
      ),
  );
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Open the Kiwi Pro interactive setup wizard.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isServerAdmin(interaction.member)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'Only server administrators can run `/setup`.')], ephemeral: true });
    }

    const embed = embeds
      .brandEmbed()
      .setTitle('☘️ Kiwi Pro Setup Wizard')
      .setDescription('Select a category below to configure it. You can run `/setup` again anytime to make changes.');

    await interaction.reply({ embeds: [embed], components: [mainMenu()], ephemeral: true });
  },

  async handleComponent(interaction) {
    if (!isServerAdmin(interaction.member)) {
      return interaction.reply({ embeds: [embeds.errorEmbed('Access Denied', 'Only server administrators can use this.')], ephemeral: true });
    }

    // Step 1: category chosen from the main select menu
    if (interaction.isStringSelectMenu() && interaction.customId === MENU_ID) {
      const choice = interaction.values[0];
      return routeToInput(interaction, choice);
    }

    // Step 2: value submitted via a channel/role select or modal
    if (interaction.isChannelSelectMenu() || interaction.isRoleSelectMenu()) {
      const [, field] = interaction.customId.split(':');
      return saveSelection(interaction, field);
    }

    if (interaction.isModalSubmit()) {
      const [, field] = interaction.customId.split(':');
      return saveModal(interaction, field);
    }
  },
};

async function routeToInput(interaction, field) {
  const singleChannelFields = ['welcomeChannelId', 'goodbyeChannelId', 'logChannelId', 'verificationChannelId'];
  const roleFields = { autoRoleId: false, moderatorRoleIds: true, ignoredRoleIds: true };
  const channelListFields = ['ignoredChannelIds'];

  if (singleChannelFields.includes(field)) {
    const row = new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder()
        .setCustomId(`setup:${field}`)
        .setPlaceholder('Select a channel')
        .addChannelTypes(ChannelType.GuildText),
    );
    return interaction.update({ content: `Select the channel for **${field}**:`, embeds: [], components: [row] });
  }

  if (field in roleFields) {
    const menu = new RoleSelectMenuBuilder().setCustomId(`setup:${field}`).setPlaceholder('Select role(s)');
    if (roleFields[field]) menu.setMinValues(1).setMaxValues(10);
    const row = new ActionRowBuilder().addComponents(menu);
    return interaction.update({ content: `Select role(s) for **${field}**:`, embeds: [], components: [row] });
  }

  if (channelListFields.includes(field)) {
    const row = new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder().setCustomId(`setup:${field}`).setPlaceholder('Select channel(s) to ignore').setMinValues(1).setMaxValues(10),
    );
    return interaction.update({ content: `Select channel(s) for **${field}**:`, embeds: [], components: [row] });
  }

  if (field === 'badWords') {
    const settings = await db.getGuildSettings(interaction.guild.id);
    const modal = new ModalBuilder().setCustomId('setup:badWords').setTitle('Bad Word Filter');
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('words')
          .setLabel('Comma-separated list of banned words')
          .setStyle(TextInputStyle.Paragraph)
          .setValue(settings.badWords.join(', ').slice(0, 4000))
          .setRequired(false),
      ),
    );
    return interaction.showModal(modal);
  }

  if (field === 'antiSpam' || field === 'antiLink' || field === 'antiRaid') {
    const settings = await db.getGuildSettings(interaction.guild.id);
    const current = settings.autoMod?.[field] || settings.security?.[field] || {};
    const modal = new ModalBuilder().setCustomId(`setup:${field}`).setTitle(`Configure ${labelFor(field)}`);

    if (field === 'antiSpam') {
      modal.addComponents(
        row('enabled', 'Enabled? (true/false)', String(current.enabled ?? true)),
        row('maxMessages', 'Max messages before action', String(current.maxMessages ?? 5)),
        row('intervalMs', 'Time window (ms)', String(current.intervalMs ?? 6000)),
        row('action', 'Action (delete/timeout/kick/ban)', String(current.action ?? 'timeout')),
        row('durationMs', 'Timeout duration (ms, if applicable)', String(current.durationMs ?? 300000)),
      );
    } else if (field === 'antiLink') {
      modal.addComponents(
        row('enabled', 'Enabled? (true/false)', String(current.enabled ?? true)),
        row('action', 'Action (delete/timeout/kick/ban)', String(current.action ?? 'delete')),
      );
    } else {
      modal.addComponents(
        row('enabled', 'Enabled? (true/false)', String(current.enabled ?? false)),
        row('joinThreshold', 'Joins to trigger alert', String(current.joinThreshold ?? 10)),
        row('intervalMs', 'Time window (ms)', String(current.intervalMs ?? 10000)),
      );
    }

    return interaction.showModal(modal);
  }
}

function row(id, label, value) {
  return new ActionRowBuilder().addComponents(
    new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(TextInputStyle.Short).setValue(value).setRequired(true),
  );
}

function labelFor(field) {
  return { antiSpam: 'Anti-Spam', antiLink: 'Anti-Link', antiRaid: 'Anti-Raid' }[field] || field;
}

async function saveSelection(interaction, field) {
  const isMulti = ['moderatorRoleIds', 'ignoredRoleIds', 'ignoredChannelIds'].includes(field);
  const value = isMulti ? interaction.values : interaction.values[0];

  await db.updateGuildSettings(interaction.guild.id, { [field]: value });

  const embed = embeds.successEmbed('Setting Saved', `**${field}** has been updated.`);
  await interaction.update({ content: null, embeds: [embed], components: [mainMenu()] });
}

async function saveModal(interaction, field) {
  if (field === 'badWords') {
    const words = interaction.fields
      .getTextInputValue('words')
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);
    await db.updateGuildSettings(interaction.guild.id, { badWords: words });
    return interaction.reply({ embeds: [embeds.successEmbed('Bad Word Filter Updated', `${words.length} word(s) saved.`)], ephemeral: true });
  }

  if (field === 'antiSpam' || field === 'antiLink') {
    const enabled = interaction.fields.getTextInputValue('enabled').toLowerCase() === 'true';
    const action = interaction.fields.getTextInputValue('action');
    const patch = { enabled, action };
    if (field === 'antiSpam') {
      patch.maxMessages = Number(interaction.fields.getTextInputValue('maxMessages')) || 5;
      patch.intervalMs = Number(interaction.fields.getTextInputValue('intervalMs')) || 6000;
      patch.durationMs = Number(interaction.fields.getTextInputValue('durationMs')) || 300000;
    }
    await db.updateGuildSettings(interaction.guild.id, { autoMod: { [field]: patch } });
    return interaction.reply({ embeds: [embeds.successEmbed(`${labelFor(field)} Updated`, 'Your changes have been saved.')], ephemeral: true });
  }

  if (field === 'antiRaid') {
    const patch = {
      enabled: interaction.fields.getTextInputValue('enabled').toLowerCase() === 'true',
      joinThreshold: Number(interaction.fields.getTextInputValue('joinThreshold')) || 10,
      intervalMs: Number(interaction.fields.getTextInputValue('intervalMs')) || 10000,
    };
    await db.updateGuildSettings(interaction.guild.id, { security: { antiRaid: patch } });
    return interaction.reply({ embeds: [embeds.successEmbed('Anti-Raid Updated', 'Your changes have been saved.')], ephemeral: true });
  }
}
