const fs = require('fs');
const path = require('path');
const { AuditLogEvent, EmbedBuilder } = require('discord.js');
const { getConfig, getChannel, getTimestamp} = require('../utils/customFunctions');
const { insertAction } = require('../utils/db');

module.exports = {
    name: 'guildMemberRemove',
    async execute(member) {
        console.log(`\n ✔️ [${getTimestamp()}] inicio guildMemberRemove`);

        const guild = member.guild;
        let config = {};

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

        // Fetch the most recent kick audit log entry
        try {
            const auditLogs = await guild.fetchAuditLogs({
                type: AuditLogEvent.MemberKick,
                limit: 1,
            });

            const kickLog = auditLogs.entries.first();

            if ((kickLog && kickLog.target.id === member.id) /*&& ((Date.now() - kickLog.createdTimestamp) < 3000)*/) {
                const { executor, reason } = kickLog;
                const reasonText = reason ? `${reason}` : 'No se especificó una razón.';
                console.log(`${member.user.tag} was kicked by ${executor.tag}. ${reasonText}`);

                const embed = {
                    color: 0xFFDD00,
                    title: 'Un miembro ha sido expulsado 😮',
                    description: `<@${member.id}> fue expulsado por <@${executor.id}>.`,
                    fields: [
                        {
                            name: 'Razón: ',
                            value: reasonText,
                        },
                    ],
                    timestamp: new Date(),
                };
                channel.send({ embeds: [embed] });

                insertAction(member.id, 'kick', executor.id);
            }

        } catch (error) {
            console.error('Error fetching audit logs:', error);
        }

        //console.log('✔️ fin de guildMemberRemove');
    },
};