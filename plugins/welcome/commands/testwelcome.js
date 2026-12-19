import { SlashCommandBuilder, PermissionFlagsBits, AttachmentBuilder, MessageFlags } from 'discord.js';
import settings from '../../../settings.js';
import { createWelcomeCard, STYLES } from '../lib/card.js';
import { resolveWelcome } from '../lib/resolve.js';

export default {
  data: new SlashCommandBuilder()
    .setName('testwelcome')
    .setDescription('معاينة صورة الترحيب')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addStringOption((o) =>
      o
        .setName('style')
        .setDescription('جرّب تصميم معين (الافتراضي: المحدد للسيرفر)')
        .addChoices(...STYLES.map((n) => ({ name: n, value: n })))
    ),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) {
      return interaction.reply({
        content: '❌ البوت مش عضو في السيرفر ده. أضِفه بلينك فيه scope `bot` + `applications.commands`.',
        flags: MessageFlags.Ephemeral,
      });
    }
    await interaction.deferReply();
    const style = interaction.options.getString('style') ?? resolveWelcome(guild).style;
    const buffer = await createWelcomeCard({
      username: interaction.member?.displayName ?? interaction.user.username,
      avatarURL: interaction.user.displayAvatarURL({ extension: 'png', size: 256 }),
      guildName: guild.name,
      memberCount: guild.memberCount,
      accent: settings.welcome?.accentColor,
      logoPath: settings.welcome?.logoPath,
      style,
    });
    await interaction.editReply({
      content: `التصميم: **${style}**`,
      files: [new AttachmentBuilder(buffer, { name: 'welcome.png' })],
    });
  },
};
