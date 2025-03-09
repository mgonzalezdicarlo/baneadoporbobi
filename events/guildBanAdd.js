const fs = require('fs');
const path = require('path');
const { AuditLogEvent } = require('discord.js');

const configPath = path.join(__dirname, '../channelConfig.json');

module.exports = {
    name: 'guildBanAdd',
    async execute(ban) {
        console.log('\n✔️ inicio guildBanAdd');

        const { guild, user: member } = ban;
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

        // Fetch the most recent ban audit log entry
        try {
            const auditLogs = await guild.fetchAuditLogs({
                type: AuditLogEvent.MemberBanAdd,
                limit: 1,
            });

            const banLog = auditLogs.entries.first();
            //console.log('\nbanLog:', banLog, '\n');
            if (banLog && banLog.target.id === member.id && ((Date.now() - banLog.createdTimestamp) < 3000)) {
                const { executor, reason } = banLog;
                const reasonText = reason ? `Reason: ${reason}` : 'No reason provided';
                console.log(`${member.tag} was banned by ${executor.tag}. ${reasonText}`);

                const embed = {
                    color: 0xFF0030,
                    title: 'Member Banned',
                    description: `<@${member.id}> was banned by <@${executor.id}>.`,
                    fields: [
                        {
                            name: 'Reason',
                            value: reasonText,
                        },
                    ],
                    timestamp: new Date(),
                };
                channel.send({ embeds: [embed] });

            } else {
                const embed = {
                    color: 0xFF0030,
                    title: 'Member Banned',
                    description: `<@${member.id}> was banned from the server.`,
                    timestamp: new Date(),
                };
                channel.send({ embeds: [embed] });
            }

            console.log('Ban notification sent.');
        } catch (error) {
            console.error('Error fetching audit logs:', error);
        }

        console.log('✔️ fin de guildBanAdd');
    },
};