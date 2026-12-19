import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('معلومات عن عضو')
    .addUserOption((o) => o.setName('user').setDescription('العضو')),
  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const embed = new EmbedBuilder()
      .setTitle(user.tag)
      .setThumbnail(user.displayAvatarURL())
      .addFields(
        { name: 'ID', value: user.id },
        { name: 'تاريخ الإنشاء', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>` }
      )
      .setColor(0x5865f2);
    await interaction.reply({ embeds: [embed] });
  },
};
