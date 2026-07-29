'use strict';

const { EmbedBuilder } = require('discord.js');
const rules = require('../config/rules.json');
const config = require('../config/config.json');

const { branding } = config;

/** Builds the "welcome" embed using placeholders {user} and {server} from rules.json. */
function buildWelcomeEmbed(member) {
  const description = rules.welcomeDescription
    .replace('{user}', `<@${member.id}>`)
    .replace('{server}', member.guild.name);

  return new EmbedBuilder()
    .setColor(branding.colorPrimary)
    .setTitle(rules.welcomeTitle)
    .setDescription(description)
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .setFooter({ text: `${branding.name} • Member #${member.guild.memberCount}` })
    .setTimestamp();
}

/** Builds the rules embed(s) from rules.json, splitting into multiple embeds if needed to respect Discord's field limits. */
function buildRulesEmbeds() {
  const embeds = [];
  let embed = new EmbedBuilder()
    .setColor(branding.colorPrimary)
    .setTitle(rules.rulesTitle)
    .setDescription(rules.rulesIntro);

  let fieldCount = 0;
  for (const section of rules.sections) {
    if (fieldCount >= 24) {
      embeds.push(embed);
      embed = new EmbedBuilder().setColor(branding.colorPrimary);
      fieldCount = 0;
    }
    embed.addFields({ name: section.heading, value: section.lines.join('\n'), inline: false });
    fieldCount += 1;
  }

  embed.addFields({ name: rules.remember.heading, value: rules.remember.lines.map((l) => `• ${l}`).join('\n') });
  embed.setFooter({ text: rules.footer }).setTimestamp();
  embeds.push(embed);

  return embeds;
}

module.exports = { buildWelcomeEmbed, buildRulesEmbeds };
