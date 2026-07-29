'use strict';

const fs = require('fs');
const path = require('path');
const { REST, Routes, Collection } = require('discord.js');
const logger = require('../utils/logger');

function loadCommands(client) {
  client.commands = new Collection();
  const commandsPath = path.join(__dirname, '..', 'commands');
  const categories = fs.readdirSync(commandsPath).filter((f) => fs.statSync(path.join(commandsPath, f)).isDirectory());

  const commandData = [];

  for (const category of categories) {
    const categoryPath = path.join(commandsPath, category);
    const files = fs.readdirSync(categoryPath).filter((f) => f.endsWith('.js'));
    for (const file of files) {
      const command = require(path.join(categoryPath, file));
      if (!command?.data || !command?.execute) {
        logger.warn(`Skipping invalid command file: ${category}/${file}`);
        continue;
      }
      client.commands.set(command.data.name, command);
      commandData.push(command.data.toJSON());
    }
  }

  logger.info(`Loaded ${client.commands.size} slash commands.`);
  return commandData;
}

async function registerCommands(client, commandData) {
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
  try {
    if (process.env.DEV_GUILD_ID) {
      await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.DEV_GUILD_ID), {
        body: commandData,
      });
      logger.info(`Registered ${commandData.length} commands to dev guild ${process.env.DEV_GUILD_ID}.`);
    } else {
      await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commandData });
      logger.info(`Registered ${commandData.length} global commands (may take up to 1 hour to propagate).`);
    }
  } catch (err) {
    logger.error('Failed to register slash commands:', err.message);
  }
}

module.exports = { loadCommands, registerCommands };
