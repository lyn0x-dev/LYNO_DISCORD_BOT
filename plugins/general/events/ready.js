import { Events, ActivityType, PermissionsBitField, PermissionFlagsBits } from 'discord.js';
import settings from '../../../settings.js';

// الصلاحيات المطلوبة: عرض الروم، إرسال رسائل، إرفاق ملفات، طرد أعضاء، إدارة الرسائل
const PERMISSIONS = new PermissionsBitField([
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.KickMembers,
  PermissionFlagsBits.ManageMessages,
]).bitfield;

export default {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    client.user.setActivity(settings.botName, { type: ActivityType.Playing });
    console.log(`✅ ${settings.botName} شغال باسم ${client.user.tag}`);

    const invite =
      `https://discord.com/api/oauth2/authorize?client_id=${client.user.id}` +
      `&permissions=${PERMISSIONS}&scope=bot%20applications.commands`;
    console.log(`🔗 رابط الدعوة: ${invite}`);

    if (client.guilds.cache.size === 0) {
      console.log('⚠️  البوت مش في أي سيرفر، افتح الرابط فوق عشان تضيفه.');
    }
  },
};
