'use strict';

const { runAutoMod } = require('../utils/autoMod');

module.exports = {
  name: 'messageCreate',
  async execute(message) {
    if (!message.guild || message.author.bot) return;
    await runAutoMod(message);
  },
};
