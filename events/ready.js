'use strict';

const { ActivityType } = require('discord.js');
const { loadCommands, registerCommands } = require('../handlers/commandHandler');
const logger = require('../utils/logger');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    logger.info(`Logged in as ${client.user.tag}`);
    const commandData = loadCommands(client);
    await registerCommands(client, commandData);

    client.user.setPresence({
      activities: [{ name: `${client.guilds.cache.size} servers | /help`, type: ActivityType.Watching }],
      status: 'online',
    });

    logger.info(`Kiwi Pro is online in ${client.guilds.cache.size} server(s).`);
  },
};
