import { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('طرد عضو')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .setDMPermission(false)
    .addUserOption((o) => o.setName('user').setDescription('العضو').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('السبب')),
  async execute(interaction) {
    const member = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason') ?? 'بدون سبب';

    if (!member?.kickable) {
      return interaction.reply({ content: '❌ مقدرش أطرد العضو ده.', flags: MessageFlags.Ephemeral });
    }
    await member.kick(reason);
    await interaction.reply(`👢 تم طرد **${member.user.tag}** | السبب: ${reason}`);
  },
};
