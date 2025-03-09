const fs = require('fs');
const path = require('path');
const { AuditLogEvent } = require('discord.js');

const configPath = path.join(__dirname, '../channelConfig.json');

module.exports = {
    name: 'guildMemberRemove',
    async execute(member) {
        console.log('\n✔️ inicio guildMemberRemove');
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

        try {
            const auditLogs = await guild.fetchAuditLogs({
                type: AuditLogEvent.MemberKick,
                limit: 1,
            });

            const kickLog = auditLogs.entries.first();
            //console.log('\nkickLog:', kickLog, '\n');
            if ((kickLog && kickLog.target.id === member.id) && ((Date.now() - kickLog.createdTimestamp) < 3000)) {
                const { executor, reason } = kickLog;
                const reasonText = reason ? `Reason: ${reason}` : 'No reason provided';
                console.log(`${member.user.tag} was kicked by ${executor.tag}. ${reasonText}`);

            const embed = {
                    color: 0xFFDD00,
                    title: 'Member Kicked',
                    description: `<@${member.id}> was kicked by <@${executor.id}>.`,
                    fields: [
                        {
                            name: 'Reason',
                            value: reasonText,
                        },
                    ],
                    timestamp: new Date(),
                };
                channel.send({ embeds: [embed] });
            }

        } catch (error) {
            console.error('Error fetching audit logs:', error);
        }

        console.log('✔️ fin de guildMemberRemove');
    },
};