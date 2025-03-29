const fs = require('fs');
const path = require('path');
const { AuditLogEvent } = require('discord.js');
const { getConfig, getChannel, getTimestamp } = require('../utils/customFunctions');
const { insertAction } = require('../utils/db');

module.exports = {
    name: 'guildMemberUpdate',
    async execute(oldMember, newMember) {
        console.log(`\n ✔️ [${getTimestamp()}] inicio guildMemberUpdate`);

        const guild = newMember.guild;

        // Get the configured channel ID
        const channelId = getConfig(guild.id);
        console.log(`Configured channel ID: ${channelId}`); // Log the configured channel ID
        if (!channelId) {
            console.log('Notification channel not set.');
            return;
        }
        const channel = getChannel(guild, channelId);
        if (!channel) {
            console.log('Configured channel not found.');
            return;
        }

        // Check if the member was timed out (communication_disabled_until is set)
        const oldTimeout = oldMember.communicationDisabledUntil ? new Date(oldMember.communicationDisabledUntil) : null;
        const newTimeout = newMember.communicationDisabledUntil ? new Date(newMember.communicationDisabledUntil) : null;

        if (!oldTimeout && newTimeout) {
            console.log('Member timeout detected.'); // Log timeout detection
            try {
                // Add a small delay to ensure audit logs are updated
                await new Promise(resolve => setTimeout(resolve, 1000));

                const auditLogs = await guild.fetchAuditLogs({
                    type: AuditLogEvent.MemberUpdate,
                    limit: 1,
                });

                const timeoutLog = auditLogs.entries.first();
                if (timeoutLog && timeoutLog.target.id === newMember.id) {
                    const { executor, reason } = timeoutLog;
                    const reasonText = reason ? `${reason}` : 'No se especificó una razón.';
                    const timeoutDuration = newTimeout - new Date();
                    const durationText = `${Math.round(timeoutDuration / 1000 / 60)} minutos`;
                    console.log(`${newMember.user.tag} was timed out by ${executor.tag}. ${reasonText}. ${durationText}`);

                    const embed = {
                        color: 0x5000FF,
                        title: 'Un miembro ha sido aislado temporalmente 😬',
                        description: `<@${newMember.id}> fue aislado temporalmente por <@${executor.id}>.`,
                        fields: [
                            {
                                name: 'Razón: ',
                                value: reasonText,
                            },
                            {
                                name: 'Duración: ',
                                value: durationText,
                            },
                        ],
                        timestamp: new Date(),
                    };
                    channel.send({ embeds: [embed] });

                    insertAction(newMember.id, 'timeout', executor.id);

                } else {
                    console.log('No relevant audit log entry found.'); // Log no relevant entry
                }
            } catch (error) {
                console.error('Error fetching audit logs:', error); // Log fetching error
            }
        } else {
            console.log('No timeout detected or already timed out.'); // Log no timeout
        }

        //console.log('✔️ fin de guildMemberUpdate');
    },
};