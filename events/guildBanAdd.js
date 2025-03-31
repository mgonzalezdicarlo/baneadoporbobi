const fs = require('fs');
const path = require('path');
const { AuditLogEvent, EmbedBuilder } = require('discord.js');
const { getConfig, getChannel, getTimestamp } = require('../utils/customFunctions');
const { insertAction } = require('../utils/db');

module.exports = {
    name: 'guildBanAdd',
    async execute(ban) {
        console.log(`\n ✔️ [${getTimestamp()}] inicio guildBanAdd`);

        const { guild, user: member } = ban;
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

        // Fetch the most recent ban audit log entry
        try {
            const auditLogs = await guild.fetchAuditLogs({
                type: AuditLogEvent.MemberBanAdd,
                limit: 1,
            });

            const banLog = auditLogs.entries.first();

            if (banLog && banLog.target.id === member.id /*&& ((Date.now() - banLog.createdTimestamp) < 3000)*/) {
                const { executor, reason } = banLog;
                const reasonText = reason ? `${reason}` : 'No se especificó una razón.';
                console.log(`${member.tag} was banned by ${executor.tag}. ${reasonText}`);

                const embed = {
                    color: 0xFF0030,
                    title: 'Un miembro ha sido baneado 😵',
                    description: `<@${member.id}> fue baneado por <@${executor.id}>.`,
                    fields: [
                        {
                            name: 'Razón: ',
                            value: reasonText,
                        },
                    ],
                    timestamp: new Date(),
                };
                channel.send({ embeds: [embed] });

                insertAction(member.id, 'ban', executor.id);
            }

        } catch (error) {
            console.error('Error fetching audit logs:', error);
        }

        //console.log('✔️ fin de guildBanAdd');
    },
};