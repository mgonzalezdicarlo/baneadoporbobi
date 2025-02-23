const fs = require('fs');
const path = require('path');
const { ChannelType } = require('discord.js');

const configPath = path.join(__dirname, '../channelConfig.json');

module.exports = {
    name: 'setchannel',
    description: 'Set the desired channel for notifications using channel ID',
    execute(message, args) {
        if (!message.member.permissions.has('MANAGE_GUILD')) {
            return message.reply('You do not have permission to set the notification channel.');
        }

        const channelId = args[0];
        const channel = message.guild.channels.cache.get(channelId);

        console.log(`Received channel ID: ${channelId}`); // Log the received channel ID
        console.log(`Found channel: ${channel ? channel.name : 'null'}`); // Log the channel name if found
        console.log(`Channel type: ${channel ? channel.type : 'null'}`); // Log the channel type if found

        if (!channel || channel.type !== ChannelType.GuildText) {
            return message.reply('Please provide a valid text channel ID.');
        }

        const guildId = message.guild.id;
        let config = {};

        // Read and parse the config file if it exists
        if (fs.existsSync(configPath)) {
            config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        }

        // Update the configuration with the new channel ID
        config[guildId] = channelId;

        // Write the updated configuration back to the file
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

        message.reply(`Notification channel set to <#${channelId}>`);
    },
};