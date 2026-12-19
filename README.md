# LINO — Discord Plugin Bot

## التشغيل
1. `npm install`
2. افتح `settings.js` وحط التوكن و clientId فقط
3. `npm run deploy`  (تسجيل الأوامر)
4. `npm start`

لازم تفعّل **Server Members Intent** من Developer Portal ← Bot.

## هيكل البلاغن
plugins/
  اسم_البلاغن/
    plugin.json      ← الاسم والإصدار و enabled
    commands/*.js    ← export default { data, execute(interaction, client) }
    events/*.js      ← export default { name, once?, execute(...args, client) }

## الترحيب
- `/welcome set channel:#روم [message:نص]` تحديد الروم وتفعيل الترحيب
- `/welcome off` / `/welcome on` إيقاف أو تفعيل
- `/welcome message text:...` تغيير النص (`{user}` و `{server}`)
- `/welcome status` عرض الإعدادات
- `/testwelcome` معاينة الصورة
لو محدّدتش روم، البوت يدوّر على روم اسمه فيه welcome أو ترحيب أو اهلا، وإلا يستخدم روم النظام.
الإعدادات بتتخزن في `data/welcome.json` (متمسحهوش عشان متضيعش الإعدادات).
