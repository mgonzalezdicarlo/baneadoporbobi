const fs = require('fs');
const path = require('path');
const { AuditLogEvent, EmbedBuilder } = require('discord.js');
const { getConfig, getChannel, getTimestamp, formatDuration } = require('../utils/customFunctions');
const { insertAction } = require('../utils/db');

module.exports = {
    name: 'guildMemberUpdate',
    async execute(oldMember, newMember) {
        console.log(`\n ✔️ [${getTimestamp()}] inicio guildMemberUpdate`);

        const guild = newMember.guild;

        const channelId = getConfig(guild.id);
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

        try {
            // Add a small delay to ensure audit logs are updated
            await new Promise(resolve => setTimeout(resolve, 1000));

            const auditLogs = await guild.fetchAuditLogs({
                type: AuditLogEvent.MemberUpdate,
                limit: 1,
            });
            const auditLogEntry = auditLogs.entries.first(); // Get the first audit log entry

            // Check if the audit log entry is recent (within a few seconds)
            const logTime = new Date(auditLogEntry.createdTimestamp);
            const currentTime = new Date();
            const timeDifference = (currentTime - logTime) / 1000; // Difference in seconds

            if (timeDifference > 5) {
                console.log('Audit log entry is too old.');
                return;
            }

            const auditLogChanges = auditLogEntry.changes; // Get the changes array of the audit log entry
            const [{ key: changeKey, old: oldChangeValue, new: newChangeValue}] = auditLogChanges;
            const {executor, reason} = auditLogEntry;

            if((changeKey === 'communication_disabled_until') && !oldTimeout && newTimeout) {
                console.log('Member timeout detected.'); // Log timeout detection

                if (auditLogEntry.target.id === newMember.id) {
                    const reasonText = reason ? `${reason}` : 'No se especificó una razón.';
                    const timeoutDuration = newTimeout - new Date();
                    const durationText = formatDuration(timeoutDuration);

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

                }

            }

            if((changeKey === 'communication_disabled_until') && oldTimeout && !newTimeout) {
                console.log('Member timeout removed.'); // Log timeout detection
            }

            if(changeKey === 'nick'){
                console.log('Nickname changed detected.'); // Log nickname change

                if(executor.id === newMember.id) { // Member changed their own nickname

                    if(oldChangeValue === undefined && newChangeValue !== undefined) {
                        // If there was no old nickname, it means a new nickname was set by the user
                        const embed = new EmbedBuilder()
                            .setColor('#F5AAB9')
                            .setTitle('¡Nueva identidad detectada! 🏳️‍⚧️⚧️')
                            .setDescription(`${newMember.user.tag} ahora quiere que le digamos... _"${newChangeValue}"_.
                              
                            Se autoproclamó con nuevo nombre. Respeto, reinvención... o ganas de joder, quién sabe.`)
                            .setTimestamp();
                        channel.send({ embeds: [embed] });

                        console.log(`${newMember.user.tag} set their own nickname to "${newChangeValue}"`);
                    }

                    if(oldChangeValue !== undefined && newChangeValue === undefined) {
                        const embed = new EmbedBuilder()
                            .setColor('#5BCFFA')
                            .setTitle('Apodo descartado 💨🔚')
                            .setDescription(`${newMember.user.tag} tiró a la basura el apodo "_${oldChangeValue}_".
                              
                            Capaz se arrepintió. Capaz era cringe. Capaz simplemente no era él. Lo bancamos igual.`)
                            .setTimestamp();
                        channel.send({ embeds: [embed] });

                        console.log(`${newMember.user.tag} removed their own nickname "${oldChangeValue}"`);
                    }

                    if(newChangeValue !== undefined && oldChangeValue !== undefined && newChangeValue !== oldChangeValue) {
                        // If there was an old nickname and a new nickname, it means the user changed their nickname
                        const embed = new EmbedBuilder()
                            .setColor('#A173E6')
                            .setTitle('Un miembro ha evolucionado 🧬✨')
                            .setDescription(`${newMember.user.tag} ha dejado atrás el apodo "_${oldChangeValue}_" y ahora quiere que le digamos... _"${newChangeValue}"_.
                              
                            ¿Cambio de etapa? ¿Crisis de identidad? ¿Nuevo branding? Nunca lo sabremos.`)
                            .setTimestamp();
                        channel.send({ embeds: [embed] });

                        console.log(`${newMember.user.tag} changed their own nickname from "${oldChangeValue}" to "${newChangeValue}"`);
                    }

                }

                if(executor.id != newMember.id) {

                    if(oldChangeValue === undefined && newChangeValue !== undefined) {
                        // If there was no old nickname, it means a new nickname was set by another user
                        const embed = new EmbedBuilder()
                            .setColor('#F5AAB9')
                            .setTitle('Un nuevo apodo ha sido impuesto 🫢')
                            .setDescription(`${newMember.user.tag} ahora tiene un apodo: _"${newChangeValue}"_.
                              
                            Lo decidió ${executor.tag}. No sabemos si fue con consentimiento... pero acá estamos.`)
                            .setTimestamp();
                        channel.send({ embeds: [embed] });

                        console.log(`${executor.tag} set a new nickname for ${newMember.user.tag}: "${newChangeValue}"`);
                    }

                    if(oldChangeValue !== undefined && newChangeValue === undefined) {
                        // If there was an old nickname, it means another user removed the nickname
                        const embed = new EmbedBuilder()
                            .setColor('#5BCFFA')
                            .setTitle('Un apodo ha sido eliminado por la fuerza 😱✂️')
                            .setDescription(`${newMember.user.tag} ya no se llama _"${oldChangeValue}"_.
                              
                            ${executor.tag} decidió que ese apodo no iba más. Fin de una era, o acto de censura, no se...`)
                            .setTimestamp();
                        channel.send({ embeds: [embed] });

                        console.log(`${executor.tag} removed the nickname "${oldChangeValue}" from ${newMember.user.tag}`);
                    }

                    if(oldChangeValue !== undefined && newChangeValue !== undefined && newChangeValue !== oldChangeValue) {
                        // If there was an old nickname and a new nickname, it means another user changed the nickname
                        const embed = new EmbedBuilder()
                            .setColor('#A173E6')
                            .setTitle('Identidad reconfigurada por terceros 🧩')
                            .setDescription(`${newMember.user.tag} ha sido renombrado de _"${oldChangeValue}"_ a _"${newChangeValue}"_ por ${executor.tag}.
                              
                            Así, sin anestesia. Esperamos que haya sido con buena onda.`)
                            .setTimestamp();
                        channel.send({ embeds: [embed] });

                        console.log(`${executor.tag} changed ${newMember.user.tag}'s nickname from "${oldChangeValue}" to "${newChangeValue}"`);
                    }


                }
            }

        } catch (error) {
            console.error('Error fetching audit logs:', error); // Log fetching error
        }

        //console.log('✔️ fin de guildMemberUpdate');
    },
};