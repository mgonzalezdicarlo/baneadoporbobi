const { AuditLogEvent } = require('discord.js');
const { getConfig, getChannel, getTimestamp, formatDuration } = require('../utils/customFunctions');
const { insertAction } = require('../utils/db');

module.exports = {
    name: 'messageDelete',
    async execute(message) {
        console.log(`\n ✔️ [${getTimestamp()}] inicio messageDelete`);

        const channelId = getConfig(message.guildId);
        if (!channelId) return;

        const channel = getChannel(message.guild, channelId);
        if (!channel) return;

        try {
            await new Promise(resolve => setTimeout(resolve, 1000));

            const auditLogs = await message.guild.fetchAuditLogs({
                type: AuditLogEvent.MessageDelete,
                limit: 1,
            });

            const auditLogEntry = auditLogs.entries.first();
            if (!auditLogEntry || !auditLogEntry.executor) return;

            const executor = auditLogEntry.executor;

            if (!message.author) {
                console.log("Message author not detected.");

                const embed = {
                    color: 0x808080,
                    title: 'Mensaje misterioso eliminado...',
                    description: executor
                        ? `<@${executor.id}> eliminó un mensaje en <#${message.channelId}>, pero no tengo idea de quién lo escribió ni qué decía.\nMedio turbio todo esto...`
                        : `Se eliminó un mensaje en <#${message.channelId}>, pero no tengo idea de quién lo escribió ni quién lo borró.\nMuy turbio todo esto...`,
                    timestamp: new Date(),
                };

                channel.send({ embeds: [embed] });
            }
            else {
                if (message.author.id === executor.id) {
                    console.log("Author deleted message");

                    if (message.content) {
                        const embed = {
                            color: 0x808080,
                            title: 'Alguien se arrepintió de lo que dijo...',
                            description: `<@${executor.id}> borró un mensajito que decía así:\n'_${message.content}_'`,
                            timestamp: new Date(),
                        };

                        channel.send({embeds: [embed]});
                    } else {
                        const embed = {
                            color: 0x808080,
                            title: 'Alguien se arrepintió de lo que dijo...',
                            description: `<@${executor.id}> borró un mensajito que estaba en <#${message.channelId}>.\n No sé qué decía, pero seguro era polémico.`,
                            timestamp: new Date(),
                        };

                        channel.send({embeds: [embed]});
                    }

                    //insertAction(message.author.id, 'msgDelete', executor.id);
                }

                if (message.author.id !== executor.id) {
                    console.log("Another member deleted message");

                    if (message.content) {
                        const embed = {
                            color: 0x808080,
                            title: 'Alguien está borrando mensajes! Ojo!',
                            description: `<@${executor.id}> borró un mensajito de <@${message.author.id}> que decía:\n'_${message.content}_'`,
                            timestamp: new Date(),
                        };

                        channel.send({embeds: [embed]});
                    } else {
                        const embed = {
                            color: 0x808080,
                            title: 'Alguien está borrando mensajes! Ojo!',
                            description: `<@${executor.id}> borró un mensajito de <@${message.author.id}> que estaba en <#${message.channelId}>.\n No sé qué decía, pero tengan cuidado!`,
                            timestamp: new Date(),
                        };

                        channel.send({embeds: [embed]});
                    }

                    //insertAction(message.author.id, 'msgDelete', executor.id);
                }
            }

        } catch (error) {
            console.error(`[${getTimestamp()}] ❌ Error en messageDelete:`, error);
        }
    },
};