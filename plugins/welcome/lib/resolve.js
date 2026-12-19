import { PermissionFlagsBits } from 'discord.js';
import settings from '../../../settings.js';
import { getGuildConfig } from './store.js';

const NAME_HINTS = ['welcome', 'ترحيب', 'الترحيب', 'اهلا', 'أهلا', 'مرحبا'];

export const DEFAULT_MESSAGE = 'اهلا بيك {user} في {server} 🎉';

function canSend(channel) {
  const me = channel.guild.members.me;
  return channel.isTextBased() && channel.permissionsFor(me)?.has([
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.AttachFiles,
  ]);
}

/** الأولوية: روم محدد بالأمر ← روم في settings.js ← بحث تلقائي بالاسم ← روم النظام */
export function resolveWelcome(guild) {
  const stored = getGuildConfig(guild.id);
  const enabled = stored.enabled ?? settings.welcome?.enabled ?? true;
  const message = stored.message ?? settings.welcome?.message ?? DEFAULT_MESSAGE;
  const style = stored.style ?? settings.welcome?.style ?? 'rotate';

  const candidates = [
    stored.channelId && guild.channels.cache.get(stored.channelId),
    settings.welcome?.channelId && guild.channels.cache.get(settings.welcome.channelId),
    guild.channels.cache.find((c) => c.isTextBased() && NAME_HINTS.some((h) => c.name.includes(h))),
    guild.systemChannel,
  ].filter(Boolean);

  const channel = candidates.find(canSend) ?? null;
  return { enabled, message, style, channel, auto: !stored.channelId };
}
