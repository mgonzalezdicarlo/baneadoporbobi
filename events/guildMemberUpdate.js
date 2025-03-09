const fs = require('fs');
const path = require('path');
const { AuditLogEvent } = require('discord.js');

const configPath = path.join(__dirname, '../channelConfig.json');

module.exports = {
    name: 'guildMemberUpdate',
    async execute(oldMember, newMember) {
        console.log('\n✔️ inicio guildMemberUpdate');

        const guild = newMember.guild;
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

        // Check if the member was timed out (communication_disabled_until is set)
        if (!oldMember.communicationDisabledUntil && newMember.communicationDisabledUntil) {
            console.log('Member timeout detected.'); // Log timeout detection
            try {
                const auditLogs = await guild.fetchAuditLogs({
                    type: AuditLogEvent.MemberUpdate,
                    limit: 1,
                });

                const timeoutLog = auditLogs.entries.first();
                if (timeoutLog && timeoutLog.target.id === newMember.id) {
                    const { executor, reason } = timeoutLog;
                    const reasonText = reason ? `Reason: ${reason}` : 'No reason provided';
                    const timeoutDuration = newMember.communicationDisabledUntil - new Date();
                    const durationText = `Duration: ${Math.round(timeoutDuration / 1000 / 60)} minutes`;

                    const embed = {
                        color: 0x5000FF,
                        title: 'Member Timed Out',
                        description: `<@${newMember.id}> was timed out by <@${executor.id}>.`,
                        fields: [
                            {
                                name: 'Reason',
                                value: reasonText,
                            },
                            {
                                name: 'Duration',
                                value: durationText,
                            },
                        ],
                        timestamp: new Date(),
                    };
                    channel.send({ embeds: [embed] });

                    console.log(`${newMember.user.tag} was timed out by ${executor.tag}. ${reasonText}. ${durationText}`);
                } else {
                    console.log('No relevant audit log entry found.'); // Log no relevant entry
                }
            } catch (error) {
                console.error('Error fetching audit logs:', error); // Log fetching error
            }
        } else {
            console.log('No timeout detected or already timed out.'); // Log no timeout
        }

        console.log('✔️ fin de guildMemberUpdate');
    },
};