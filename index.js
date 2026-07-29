'use strict';

require('dotenv').config();
const { Client, GatewayIntentBits, Partials } = require('discord.js');
const { loadEvents } = require('./handlers/eventHandler');
const logger = require('./utils/logger');
const db = require('./utils/database');

if (!process.env.DISCORD_TOKEN || !process.env.CLIENT_ID) {
  logger.error('Missing DISCORD_TOKEN or CLIENT_ID in your .env file. See .env.example.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildVoiceStates,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.GuildMember, Partials.User],
});

client.tempBans = [];

loadEvents(client);

// Background scheduler: releases temporary bans/timeouts that have expired.
// Timeouts are handled natively by Discord; this covers temporary bans.
setInterval(async () => {
  if (!client.tempBans.length) return;
  const now = Date.now();
  const due = client.tempBans.filter((b) => b.expiresAt <= now);
  if (!due.length) return;

  client.tempBans = client.tempBans.filter((b) => b.expiresAt > now);

  for (const ban of due) {
    try {
      const guild = await client.guilds.fetch(ban.guildId);
      await guild.members.unban(ban.userId, 'Temporary ban expired').catch(() => {});
      logger.info(`Temporary ban expired and lifted for user ${ban.userId} in guild ${ban.guildId}.`);
    } catch (err) {
      logger.error('Failed to lift temporary ban:', err.message);
    }
  }
}, 60000);

process.on('unhandledRejection', (err) => logger.error('Unhandled promise rejection:', err));
process.on('uncaughtException', (err) => logger.error('Uncaught exception:', err));

client.login(process.env.DISCORD_TOKEN);

module.exports = client;
