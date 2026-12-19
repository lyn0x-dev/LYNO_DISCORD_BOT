import { Client, Collection, GatewayIntentBits, REST, Routes } from 'discord.js';
import { loadPlugins } from './src/utils/loadPlugins.js';
import settings from './settings.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

client.commands = new Collection();

const { commands, events } = await loadPlugins();

for (const cmd of commands) client.commands.set(cmd.data.name, cmd);

for (const event of events) {
  const run = (...args) => event.execute(...args, client);
  if (event.once) client.once(event.name, run);
  else client.on(event.name, run);
}

process.on('unhandledRejection', (err) => console.error('Unhandled:', err));

// تسجيل الأوامر تلقائيًا عند كل تشغيل (بدل npm run deploy)
try {
  const rest = new REST({ version: '10' }).setToken(settings.token);
  const route = settings.guildId
    ? Routes.applicationGuildCommands(settings.clientId, settings.guildId)
    : Routes.applicationCommands(settings.clientId);
  const body = commands.map((c) => c.data.toJSON());
  await rest.put(route, { body });
  console.log(`✅ تم تسجيل ${body.length} أمر ${settings.guildId ? '(سيرفر)' : '(عام)'}`);
} catch (err) {
  console.error('❌ فشل تسجيل الأوامر:', err);
}

client.login(settings.token);
