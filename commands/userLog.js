const { SlashCommandBuilder } = require('@discordjs/builders');
const { EmbedBuilder } = require('discord.js');
const { getLast15Actions } = require('../utils/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('userlog')
        .setDescription('Muestra los últimos 15 registros de un usuario.')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('El usuario cuyos registros quieres ver.')
                .setRequired(true)),
    async execute(interaction) {
        const user = interaction.options.getUser('user');

        if (!user) {
            return interaction.reply('Usuario no encontrado.');
        }

        getLast15Actions(user.id, async (err, logs) => {
            if (err) {
                return interaction.reply('Hubo un error al recuperar los registros para este usuario.');
            }

            if (!logs || logs.length === 0) {
                return interaction.reply('No hay registros para mostrar de este usuario.');
            }

            const actionTranslations = {
                ban: 'fue baneado',
                kick: 'fue expulsado',
                timeout: 'fue aislado temporalmente'
            };

            const logMessages = await Promise.all(
                logs.map(async log => {
                    try {
                        const victim = await interaction.client.users.fetch(log.user_id);
                        const actionTranslation = actionTranslations[log.action_type] || log.action_type;
                        return `• _${victim.tag}_ ${actionTranslation} el ${new Date(log.timestamp).toLocaleDateString()}`;
                    } catch (error) {
                        console.error(`Failed to fetch user with ID ${log.user_id} on userLog command:`, error);
                        return `${log.user_id} ${log.action_type} el ${new Date(log.timestamp).toLocaleDateString()}`;
                    }
                })
            );

            const embed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle(`Las ultimas 15 mogolicadas de _**${user.tag}**_`)
                .setDescription(logMessages.join('\n'))
                .setTimestamp();

            interaction.reply({
                embeds: [embed],
                allowedMentions: { parse: ['users'] }
            });

        });
    },
};