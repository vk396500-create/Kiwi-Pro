'use strict';

/**
 * Storage abstraction layer.
 *
 * DB_DRIVER=json (default): each guild's settings live in data/guilds/<guildId>.json
 * DB_DRIVER=mongodb: swap in your own Mongo implementation by filling in the
 *   methods below (a MongoDB skeleton is provided but commented out) — nothing
 *   else in the codebase needs to change since every file talks to this module.
 */

const fs = require('fs');
const path = require('path');
const defaultConfig = require('../config/config.json');

const DRIVER = process.env.DB_DRIVER || 'json';
const GUILDS_DIR = path.join(__dirname, '..', 'data', 'guilds');
const MOD_DIR = path.join(__dirname, '..', 'data', 'moderation');

for (const dir of [GUILDS_DIR, MOD_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function guildFile(guildId) {
  return path.join(GUILDS_DIR, `${guildId}.json`);
}

function modFile(guildId) {
  return path.join(MOD_DIR, `${guildId}.json`);
}

function readJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    const raw = fs.readFileSync(file, 'utf8');
    return raw.trim() ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.error(`[Database] Failed to read ${file}:`, err);
    return fallback;
  }
}

function writeJson(file, data) {
  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error(`[Database] Failed to write ${file}:`, err);
    return false;
  }
}

// ---------- JSON driver ----------
const jsonDriver = {
  async getGuildSettings(guildId) {
    const stored = readJson(guildFile(guildId), null);
    if (!stored) {
      const fresh = structuredClone(defaultConfig.defaultGuildSettings);
      writeJson(guildFile(guildId), fresh);
      return fresh;
    }
    // merge in any new default keys added after the guild file was created
    return { ...structuredClone(defaultConfig.defaultGuildSettings), ...stored };
  },

  async setGuildSettings(guildId, settings) {
    writeJson(guildFile(guildId), settings);
    return settings;
  },

  async updateGuildSettings(guildId, partial) {
    const current = await this.getGuildSettings(guildId);
    const merged = deepMerge(current, partial);
    writeJson(guildFile(guildId), merged);
    return merged;
  },

  async getModerationData(guildId) {
    return readJson(modFile(guildId), { cases: [], notes: {}, nextCaseId: 1 });
  },

  async setModerationData(guildId, data) {
    writeJson(modFile(guildId), data);
    return data;
  },

  async addCase(guildId, caseData) {
    const data = await this.getModerationData(guildId);
    const entry = { id: data.nextCaseId, createdAt: Date.now(), ...caseData };
    data.cases.push(entry);
    data.nextCaseId += 1;
    await this.setModerationData(guildId, data);
    return entry;
  },

  async getUserCases(guildId, userId) {
    const data = await this.getModerationData(guildId);
    return data.cases.filter((c) => c.userId === userId);
  },

  async clearUserCases(guildId, userId) {
    const data = await this.getModerationData(guildId);
    const before = data.cases.length;
    data.cases = data.cases.filter((c) => c.userId !== userId);
    await this.setModerationData(guildId, data);
    return before - data.cases.length;
  },

  async addNote(guildId, userId, note) {
    const data = await this.getModerationData(guildId);
    if (!data.notes[userId]) data.notes[userId] = [];
    const entry = { id: data.notes[userId].length + 1, note: note.text, moderatorId: note.moderatorId, createdAt: Date.now() };
    data.notes[userId].push(entry);
    await this.setModerationData(guildId, data);
    return entry;
  },

  async getNotes(guildId, userId) {
    const data = await this.getModerationData(guildId);
    return data.notes[userId] || [];
  },

  async removeNote(guildId, userId, noteId) {
    const data = await this.getModerationData(guildId);
    if (!data.notes[userId]) return false;
    const before = data.notes[userId].length;
    data.notes[userId] = data.notes[userId].filter((n) => n.id !== Number(noteId));
    await this.setModerationData(guildId, data);
    return data.notes[userId].length < before;
  },
};

function deepMerge(target, source) {
  const output = { ...target };
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === 'object' &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === 'object'
    ) {
      output[key] = deepMerge(target[key], source[key]);
    } else {
      output[key] = source[key];
    }
  }
  return output;
}

/*
// ---------- MongoDB driver skeleton (fill in to switch DB_DRIVER=mongodb) ----------
const { MongoClient } = require('mongodb');
let mongoClient, mongoDb;

async function initMongo() {
  mongoClient = new MongoClient(process.env.MONGODB_URI);
  await mongoClient.connect();
  mongoDb = mongoClient.db('kiwipro');
}

const mongoDriver = {
  async getGuildSettings(guildId) {
    const doc = await mongoDb.collection('guildSettings').findOne({ guildId });
    return doc ? doc.settings : structuredClone(defaultConfig.defaultGuildSettings);
  },
  async setGuildSettings(guildId, settings) {
    await mongoDb.collection('guildSettings').updateOne(
      { guildId }, { $set: { settings } }, { upsert: true }
    );
    return settings;
  },
  // ... implement the remaining methods to match jsonDriver's interface
};
*/

module.exports = DRIVER === 'mongodb' ? jsonDriver /* swap to mongoDriver once implemented */ : jsonDriver;
