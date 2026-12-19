import { SlashCommandBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder().setName('ping').setDescription('يعرض سرعة استجابة البوت'),
  async execute(interaction, client) {
    await interaction.reply(`🏓 Pong! \`${client.ws.ping}ms\``);
  },
};
