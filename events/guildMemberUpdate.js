const fs = require('fs');
const path = require('path');
const { AuditLogEvent,  EmbedBuilder } = require('discord.js');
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


        //Nickname Changes
        if (oldMember.nickname !== newMember.nickname) {
            console.log('Nickname change detected.'); // Log nickname change detection
            let message;

            if (oldMember.nickname === null && newMember.nickname !== null) {
                // If there was no old nickname, it means a new nickname was set
                message = `De ahora en más, ${newMember.user.tag} quiere que le llamemos por su nuevo apodo... "_${newMember.nickname}_"`;
                const embed = new EmbedBuilder()
                    .setColor('#0099ff')
                    .setTitle('Un miembro ha cambiado su identidad 🏳️‍⚧️⚧️')
                    .setDescription(message)
                    .setTimestamp();
                channel.send({ embeds: [embed] });

            } else if (!!oldMember.nickname && !newMember.nickname) {
                // If the new nickname is null, it means the nickname was removed
                message = `Parece que ${newMember.user.tag} se ha despojado de su apodo... "_${oldMember.nickname}_"`;
                const embed = new EmbedBuilder()
                    .setColor('#0099ff')
                    .setTitle('Un miembro ha recuperado su identidad original 🔄👍')
                    .setDescription(message)
                    .setTimestamp();
                channel.send({ embeds: [embed] });

            } else if (oldMember.nickname !== newMember.nickname) {
                // If the nickname was changed by someone else
                const auditLogs = await newMember.guild.fetchAuditLogs({
                    type: '24',
                    limit: 1
                });
                const logEntry = auditLogs.entries.first();
                const { executor, target } = logEntry;

                if (target.id === newMember.id) {
                    message = `${executor.tag} ha apodado a ${newMember.user.tag} de ${oldMember.nickname} a ${newMember.nickname}`;
                } else {
                    message = `El usuario ${newMember.user.tag} se cambió de identidad a ${newMember.nickname}`;
                }
            }

            /*
            if (message) {
                const embed = new EmbedBuilder()
                    .setColor('#0099ff')
                    .setTitle('Un miembro ha cambiado su identidad 🏳️‍⚧️⚧️')
                    .setDescription(message)
                    .setTimestamp();

                channel.send({ embeds: [embed], allowedMentions: { parse: ['users'] } });
            }
            */
        }

        //console.log('✔️ fin de guildMemberUpdate');
    },
};