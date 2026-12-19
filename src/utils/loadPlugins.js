import { readdirSync, existsSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const PLUGINS_DIR = join(__dirname, '..', '..', 'plugins');

async function importFolder(dir) {
  if (!existsSync(dir)) return [];
  const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
  const result = [];
  for (const file of files) {
    try {
      const mod = await import(pathToFileURL(join(dir, file)).href);
      result.push({ file, data: mod.default });
    } catch (err) {
      console.error(`❌ فشل تحميل ${file}:`, err);
    }
  }
  return result;
}

/** يرجع كل الأوامر والأحداث من كل البلاغنز المفعّلة */
export async function loadPlugins() {
  const commands = [];
  const events = [];
  const plugins = [];

  if (!existsSync(PLUGINS_DIR)) return { commands, events, plugins };

  const folders = readdirSync(PLUGINS_DIR).filter((f) =>
    statSync(join(PLUGINS_DIR, f)).isDirectory()
  );

  for (const folder of folders) {
    const root = join(PLUGINS_DIR, folder);
    const metaPath = join(root, 'plugin.json');
    const meta = existsSync(metaPath)
      ? JSON.parse(readFileSync(metaPath, 'utf8'))
      : { name: folder, enabled: true };

    if (meta.enabled === false) {
      console.log(`⏸️  البلاغن ${meta.name} متعطل`);
      continue;
    }

    const cmds = await importFolder(join(root, 'commands'));
    const evts = await importFolder(join(root, 'events'));

    for (const { file, data } of cmds) {
      if (!data?.data || !data?.execute) {
        console.warn(`⚠️  ${folder}/commands/${file} ناقصه data أو execute`);
        continue;
      }
      commands.push({ ...data, plugin: meta.name });
    }
    for (const { file, data } of evts) {
      if (!data?.name || !data?.execute) {
        console.warn(`⚠️  ${folder}/events/${file} ناقص name أو execute`);
        continue;
      }
      events.push({ ...data, plugin: meta.name });
    }

    plugins.push(meta.name);
    console.log(`🔌 ${meta.name}: ${cmds.length} أمر، ${evts.length} حدث`);
  }

  return { commands, events, plugins };
}
