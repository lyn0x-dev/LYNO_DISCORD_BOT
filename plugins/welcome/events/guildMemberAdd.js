import { Events, AttachmentBuilder } from 'discord.js';
import settings from '../../../settings.js';
import { createWelcomeCard } from '../lib/card.js';
import { resolveWelcome } from '../lib/resolve.js';

export default {
  name: Events.GuildMemberAdd,
  async execute(member) {
    if (member.user.bot) return;

    const { enabled, message, style, channel } = resolveWelcome(member.guild);
    if (!enabled || !channel) return;

    try {
      const buffer = await createWelcomeCard({
        username: member.displayName,
        avatarURL: member.user.displayAvatarURL({ extension: 'png', size: 256 }),
        guildName: member.guild.name,
        memberCount: member.guild.memberCount,
        accent: settings.welcome?.accentColor,
        logoPath: settings.welcome?.logoPath,
        style,
      });

      const content = message
        .replaceAll('{user}', `${member}`)
        .replaceAll('{server}', member.guild.name);

      await channel.send({
        content,
        files: [new AttachmentBuilder(buffer, { name: 'welcome.png' })],
      });
    } catch (err) {
      console.error('خطأ في رسالة الترحيب:', err);
    }
  },
};
