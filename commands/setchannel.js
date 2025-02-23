const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '../channelConfig.json');

module.exports = {
    name: 'setchannel',
    description: 'Set the desired channel for notifications using channel ID',
    execute(message, args) {
        if (!message.member.permissions.has('MANAGE_GUILD')) {
            return message.reply('You do not have permission to set the notification channel.');
        }

        const channelId = args[0];
        console.log(`Channel ID: ${channelId}`);
        const channel = message.guild.channels.cache.get(channelId);
        console.log(`Channel: ${channel}`);
        console.log(`Channel Type: ${channel ? channel.type : 'undefined'}`);

        if (!channel || channel.type !== 'GUILD_TEXT') {
            return message.reply('Please provide a valid text channel ID.');
        }

        const guildId = message.guild.id;
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

        config[guildId] = channelId;
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

        message.reply(`Notification channel set to ${channel}`);
    },
};