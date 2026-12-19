export default {
  botName: 'LINO',

  token: '',
  clientId: '',
  // اختياري: لو كتبته الأوامر تتسجل في السيرفر فورًا (مناسب للتجربة)، سيبه '' للتسجيل العام
  guildId: '',

  welcome: {
    enabled: true,
    // اختياري: الأفضل تحدد الروم من ديسكورد بأمر /welcome set (وليه الأولوية على ده)
    channelId: '',
    // الكلام اللي فوق الصورة، {user} = منشن العضو، {server} = اسم السيرفر
    message: 'اهلا بيك {user} في {server} 🎉',
    // التصميم: rotate (يتبدل تلقائيًا) | classic | center | gradient | minimal | neon
    style: 'rotate',
    accentColor: '#a78bfa', // لون اسم العضو وحلقة الصورة
    logoPath: './assets/logo.png', // لوجو صغير تحت يمين الصورة، سيبه '' لو مش عايزه
  },
};
