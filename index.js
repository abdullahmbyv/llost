const { Client, GatewayIntentBits, Partials, EmbedBuilder, SlashCommandBuilder, REST, Routes } = require('discord.js');

const TOKEN = process.env.TOKEN;
const CLIENT_ID = '1508418782840881172';
const GUILD_ID = '1492290721691078788';
const ADMIN_IDS = ['1230194133910425622', '1231237257667678341', '1406737434150043790', '1463378261408223325'];

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMessageReactions, GatewayIntentBits.GuildMembers],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

const reactionRoles = new Map();

const commands = [
    new SlashCommandBuilder().setName('create-reaction').setDescription('إنشاء رياكشن رول')
        .addStringOption(o => o.setName('title').setDescription('العنوان').setRequired(true))
        .addStringOption(o => o.setName('description').setDescription('الوصف').setRequired(true))
        .addStringOption(o => o.setName('roles').setDescription('الروابط').setRequired(true)),
    new SlashCommandBuilder().setName('add-role').setDescription('إضافة رتبة لعضو')
        .addUserOption(o => o.setName('user').setDescription('العضو').setRequired(true))
        .addRoleOption(o => o.setName('role').setDescription('الرتبة').setRequired(true))
];

const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
    try { await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands }); } 
    catch (err) { console.error(err); }
})();

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (!ADMIN_IDS.includes(interaction.user.id)) return interaction.reply({ content: 'ليس لديك صلاحية', ephemeral: true });

  if (interaction.commandName === 'create-reaction') {
      await interaction.deferReply({ ephemeral: true });
      const title = interaction.options.getString('title');
      const description = interaction.options.getString('description');
      const rolesInput = interaction.options.getString('roles');
      const embed = new EmbedBuilder().setTitle(title).setDescription(description).setColor('#0b0f1a');
      const msg = await interaction.channel.send({ embeds: [embed] });
      const pairs = rolesInput.split(',');
      for (const pair of pairs) {
          const cleanPair = pair.replace(/[()]/g, '');
          const [left, right] = cleanPair.split('=');
          if (left && right) {
              let emoji = left.trim();
              let roleId = right.trim();
              if (/^\d+$/.test(left.trim())) { emoji = right.trim(); roleId = left.trim(); }
              const emojiKey = emoji.match(/:(\d+)>/) ? emoji.match(/:(\d+)>/)[1] : emoji;
              reactionRoles.set(`${msg.id}-${emojiKey}`, roleId);
              await msg.react(emoji).catch(() => {});
              await new Promise(r => setTimeout(r, 500));
          }
      }
      await interaction.editReply({ content: '✅ تم إنشاء القائمة!' });
  }

  if (interaction.commandName === 'add-role') {
      const member = interaction.options.getMember('user');
      const role = interaction.options.getRole('role');
      await member.roles.add(role);
      await interaction.reply({ content: `✅ تم إضافة ${role.name} لـ ${member.user.username}`, ephemeral: true });
  }
});

client.on('messageReactionAdd', async (reaction, user) => {
  if (user.bot) return;
  const emojiKey = reaction.emoji.id || reaction.emoji.name;
  const roleId = reactionRoles.get(`${reaction.message.id}-${emojiKey}`);
  if (roleId) {
      const member = await reaction.message.guild.members.fetch(user.id);
      await member.roles.add(roleId).catch(console.error);
  }
});