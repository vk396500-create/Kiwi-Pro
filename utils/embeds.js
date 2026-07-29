'use strict';

const { EmbedBuilder } = require('discord.js');
const config = require('../config/config.json');

const { branding } = config;

function baseEmbed() {
  return new EmbedBuilder()
    .setFooter({ text: branding.footerText, iconURL: branding.thumbnail })
    .setTimestamp();
}

function successEmbed(title, description) {
  return baseEmbed().setColor(branding.colorSuccess).setTitle(`✅ ${title}`).setDescription(description || null);
}

function errorEmbed(title, description) {
  return baseEmbed().setColor(branding.colorError).setTitle(`❌ ${title}`).setDescription(description || null);
}

function warningEmbed(title, description) {
  return baseEmbed().setColor(branding.colorWarning).setTitle(`⚠️ ${title}`).setDescription(description || null);
}

function infoEmbed(title, description) {
  return baseEmbed().setColor(branding.colorInfo).setTitle(title).setDescription(description || null);
}

function brandEmbed() {
  return baseEmbed().setColor(branding.colorPrimary);
}

module.exports = { successEmbed, errorEmbed, warningEmbed, infoEmbed, brandEmbed, baseEmbed };
