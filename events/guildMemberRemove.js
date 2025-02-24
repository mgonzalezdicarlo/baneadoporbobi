const fs = require('fs');
const path = require('path');
const { AuditLogEvent } = require('discord.js');

const configPath = path.join(__dirname, '../channelConfig.json');

module.exports = {
    name: 'guildMemberRemove',
    async execute(member) {
        console.log('\n✔️ inicio de la ejecución del evento guildMemberRemove');
        const guild = member.guild;
        let config = {};

        // Read and parse the config file if it exists
        if (fs.existsSync(configPath)) {
            config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        }

        const channelId = config[guild.id];

        console.log(`Configured channel ID: ${channelId}`); // Log the configured channel ID

        if (!channelId) {
            console.log('Notification channel not set.');
            return;
        }

        const channel = guild.channels.cache.get(channelId);
        console.log(`Found channel: ${channel ? channel.name : 'null'}`); // Log the channel name if found
        console.log(`Channel type: ${channel ? channel.type : 'null'}`); // Log the channel type if found

        if (!channel) {
            console.log('Configured channel not found.');
            return;
        }

        const auditLogs = await guild.fetchAuditLogs({
            type: AuditLogEvent.MemberKick,
            limit: 1,
        });

        const kickLog = auditLogs.entries.first();
        console.log(auditLogs.entries.first());
        if (kickLog && kickLog.target.id === member.id) {
            const { executor } = kickLog;
            console.log(`${member.user.tag} was kicked by ${executor.tag}`);
            channel.send(`${member.user.tag} was kicked by ${executor.tag}`);
        } else {
            console.log(`${member.user.tag} has left the server.`);
            channel.send(`${member.user.tag} has left the server.`);
        }

        console.log('\n✔️ fin de la ejecución del evento');
    },
};