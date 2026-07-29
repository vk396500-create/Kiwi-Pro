'use strict';

const embeds = require('../utils/embeds');
const logger = require('../utils/logger');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    // Slash commands
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      try {
        await command.execute(interaction, client);
      } catch (err) {
        logger.error(`Error executing /${interaction.commandName}:`, err);
        const errorReply = { embeds: [embeds.errorEmbed('Command Error', 'Something went wrong while running that command. Please try again or contact an administrator.')], ephemeral: true };
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(errorReply).catch(() => {});
        } else {
          await interaction.reply(errorReply).catch(() => {});
        }
      }
      return;
    }

    // Buttons, select menus, modals -> delegated to the owning command via customId prefix "commandName:action"
    if (interaction.isButton() || interaction.isAnySelectMenu() || interaction.isModalSubmit()) {
      const [commandName] = interaction.customId.split(':');
      const command = client.commands.get(commandName);
      if (command?.handleComponent) {
        try {
          await command.handleComponent(interaction, client);
        } catch (err) {
          logger.error(`Error handling component for ${commandName}:`, err);
          const errorReply = { embeds: [embeds.errorEmbed('Interaction Error', 'Something went wrong processing that action.')], ephemeral: true };
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp(errorReply).catch(() => {});
          } else {
            await interaction.reply(errorReply).catch(() => {});
          }
        }
      }
    }
  },
};
