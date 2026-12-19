import { REST, Routes } from 'discord.js';
import { loadPlugins } from './utils/loadPlugins.js';
import settings from '../settings.js';

const { commands } = await loadPlugins();
const body = commands.map((c) => c.data.toJSON());
const rest = new REST({ version: '10' }).setToken(settings.token);

const route = settings.guildId
  ? Routes.applicationGuildCommands(settings.clientId, settings.guildId)
  : Routes.applicationCommands(settings.clientId);

await rest.put(route, { body });
console.log(`✅ تم تسجيل ${body.length} أمر ${settings.guildId ? '(سيرفر)' : '(عام)'}`);
