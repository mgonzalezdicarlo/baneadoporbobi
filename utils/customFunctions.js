// Get the configured channel ID

const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '../channelConfig.json');

function getConfig(guildId) {
    let config = {};

    if (fs.existsSync(configPath)) {
        config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }

    return config[guildId];
}

function getChannel(guild, channelId) {
    const channel = guild.channels.cache.get(channelId);
    console.log(`Found channel: ${channel ? channel.name : 'null'}`); // Log the channel name if found
    console.log(`Channel type: ${channel ? channel.type : 'null'}`); // Log the channel type if found

    return channel;
}

module.exports = {
    getConfig,
    getChannel,
};