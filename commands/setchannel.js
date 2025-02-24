const fs = require('fs');
const path = require('path');
const { PermissionsBitField } = require('discord.js');
const configPath = path.join(__dirname, '../channelConfig.json');

module.exports = {
    name: 'setchannel',
    async execute(message, args) {
        // Check if the user has the proper permissions
        if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
            return message.reply('You do not have permission to use this command.');
        }

        const channelId = args[0];
        const channel = message.guild.channels.cache.get(channelId);

        console.log(`\nReceived channel ID: ${channelId}`); // Log the received channel ID
        console.log(`Found channel: ${channel ? channel.name : 'null'}`); // Log the channel name if found
        console.log(`Channel type: ${channel ? channel.type : 'null'}`); // Log the channel type if found


        // Check if a channel is mentioned
        if (!channel) {
            return message.reply('Please mention a valid channel.');
        }

        // Read the existing config file or create a new one if it doesn't exist
        let config = {};
        if (fs.existsSync(configPath)) {
            config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        } else {
            fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
        }

        // Update the config with the new channel ID for the guild
        config[message.guild.id] = channel.id;
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
        message.reply(`Notification channel has been set to <#${channelId}>.`);

        // Log the updated configuration for debugging
        console.log('Updated configuration:', config);
    },
};