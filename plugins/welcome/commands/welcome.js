import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  MessageFlags,
} from 'discord.js';
import { setGuildConfig } from '../lib/store.js';
import { resolveWelcome, DEFAULT_MESSAGE } from '../lib/resolve.js';
import { STYLES } from '../lib/card.js';

export default {
  data: new SlashCommandBuilder()
    .setName('welcome')
    .setDescription('إعدادات رسالة الترحيب')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand((s) =>
      s
        .setName('set')
        .setDescription('تحديد روم الترحيب (وتفعيله)')
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('الروم')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true)
        )
        .addStringOption((o) =>
          o.setName('message').setDescription('النص فوق الصورة، استخدم {user} و {server}')
        )
    )
    .addSubcommand((s) => s.setName('on').setDescription('تفعيل الترحيب'))
    .addSubcommand((s) => s.setName('off').setDescription('إيقاف الترحيب'))
    .addSubcommand((s) =>
      s
        .setName('message')
        .setDescription('تغيير نص الترحيب فقط')
        .addStringOption((o) =>
          o.setName('text').setDescription('استخدم {user} و {server}').setRequired(true)
        )
    )
    .addSubcommand((s) =>
      s
        .setName('style')
        .setDescription('اختيار تصميم صورة الترحيب')
        .addStringOption((o) =>
          o
            .setName('name')
            .setDescription('التصميم (rotate = يتبدل تلقائيًا)')
            .setRequired(true)
            .addChoices(...STYLES.map((n) => ({ name: n, value: n })))
        )
    )
    .addSubcommand((s) => s.setName('status').setDescription('عرض الإعدادات الحالية')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild;
    const eph = { flags: MessageFlags.Ephemeral };

    if (sub === 'set') {
      const channel = interaction.options.getChannel('channel');
      const message = interaction.options.getString('message');
      setGuildConfig(guild.id, {
        channelId: channel.id,
        enabled: true,
        ...(message ? { message } : {}),
      });

      const { channel: ok } = resolveWelcome(guild);
      const warn =
        ok?.id === channel.id
          ? ''
          : '\n⚠️ البوت مش معاه صلاحيات **View Channel / Send Messages / Attach Files** في الروم ده.';
      return interaction.reply({ content: `✅ تم تحديد ${channel} كروم للترحيب.${warn}`, ...eph });
    }

    if (sub === 'on' || sub === 'off') {
      setGuildConfig(guild.id, { enabled: sub === 'on' });
      return interaction.reply({
        content: sub === 'on' ? '✅ تم تفعيل الترحيب.' : '⏸️ تم إيقاف الترحيب.',
        ...eph,
      });
    }

    if (sub === 'message') {
      setGuildConfig(guild.id, { message: interaction.options.getString('text') });
      return interaction.reply({ content: '✅ تم تحديث نص الترحيب.', ...eph });
    }

    if (sub === 'style') {
      const name = interaction.options.getString('name');
      setGuildConfig(guild.id, { style: name });
      return interaction.reply({ content: `✅ تم اختيار التصميم: **${name}**. جرّبه بـ \`/testwelcome\`.`, ...eph });
    }

    // status
    const { enabled, message, style, channel, auto } = resolveWelcome(guild);
    return interaction.reply({
      content: [
        `**الحالة:** ${enabled ? '✅ مفعّل' : '⏸️ متوقف'}`,
        `**الروم:** ${channel ? `${channel}${auto ? ' (تلقائي)' : ''}` : '❌ مفيش روم مناسب، استخدم `/welcome set`'}`,
        `**النص:** ${message || DEFAULT_MESSAGE}`,
        `**التصميم:** ${style}`,
      ].join('\n'),
      ...eph,
    });
  },
};
