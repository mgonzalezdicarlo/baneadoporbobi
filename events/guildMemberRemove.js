const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '../channelConfig.json');

module.exports = {
    name: 'guildMemberRemove',
    async execute(member) {
        const guild = member.guild;
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        const channelId = config[guild.id];

        console.log(`Configured channel ID: ${channelId}`); // Log the configured channel ID

        if (!channelId) {
            console.log('Notification channel not set.');
            return;
        }

        const channel = guild.channels.cache.get(channelId);
        console.log(`Found channel: ${channel ? channel.name : 'null'}`); // Log the channel name if found

        if (!channel) {
            console.log('Configured channel not found.');
            return;
        }

        const auditLogs = await guild.fetchAuditLogs({
            type: 'MEMBER_KICK',
            limit: 1,
        });

        const kickLog = auditLogs.entries.first();
        if (kickLog && kickLog.target.id === member.id) {
            const { executor } = kickLog;
            channel.send(`${member.user.tag} was kicked by ${executor.tag}`);
        } else {
            channel.send(`${member.user.tag} has left the server.`);
        }
    },
};