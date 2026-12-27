import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { BLACKLIST_FILE, DATA_DIR, LABEL_FILE, LOG_FILE, STATE_FILE, WHITELIST_FILE } from './constants.js';
export async function ensureStorage() { await mkdir(DATA_DIR, { recursive: true }); }
export async function readJson(file, fallback) { await ensureStorage(); if (!existsSync(file)) return fallback; try { return JSON.parse(await readFile(file, 'utf8')); } catch { return fallback; } }
export async function writeJson(file, value) { await ensureStorage(); await writeFile(file, JSON.stringify(value, null, 2)); }
export async function state() { return readJson(STATE_FILE, { killSwitch: false, updatedAt: null }); }
export async function updateState(value) { await writeJson(STATE_FILE, { ...await state(), ...value, updatedAt: new Date().toISOString() }); }
export async function labels() { return readJson(LABEL_FILE, {}); }
export async function writeLabels(value) { return writeJson(LABEL_FILE, value); }
export async function appendLog(action, record) { await ensureStorage(); await appendFile(LOG_FILE, JSON.stringify({ at: new Date().toISOString(), action, ...record }) + '\n'); }
export async function logs() { if (!existsSync(LOG_FILE)) return []; return (await readFile(LOG_FILE, 'utf8')).split('\n').filter(Boolean).map((line) => JSON.parse(line)); }
export async function registry(file) { const result = await readJson(file, { addresses: [] }); return new Set((result.addresses || []).map((item) => typeof item === 'string' ? item.toLowerCase() : item.address.toLowerCase())); }
export async function registryRecord(file, address) { const result = await readJson(file, { addresses: [] }); return (result.addresses || []).find((item) => (typeof item === 'string' ? item : item.address).toLowerCase() === address.toLowerCase()) || null; }
export async function whitelist() { return registry(WHITELIST_FILE); }
export async function whitelistRecord(address) { return registryRecord(WHITELIST_FILE, address); }
export async function blacklist() { return registry(BLACKLIST_FILE); }
