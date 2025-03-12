const { SlashCommandBuilder } = require('@discordjs/builders');
const { EmbedBuilder } = require('discord.js');
const { getTop3ActionTakers } = require('../utils/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('top3insos')
        .setDescription('Consultá el top 3 de insos, osea las personas que más expulsaron, banearon y aislaron a otros.'),
    async execute(interaction) {
        getTop3ActionTakers(async (err, actionTakers) => {
            if (err) {
                console.error('Error retrieving top action takers:', err);
                return interaction.reply('Hubo un error al buscar a los 3 insoportables.');
            }

            if (actionTakers.length === 0) {
                return interaction.reply('No hubo miembros encontrados.');
            }

            const topActionTakers = await Promise.all(actionTakers.map(async (actionTaker, index) => {
                try {
                    let user;
                    try {
                        user = await interaction.guild.members.fetch(actionTaker.executor_id);
                    } catch {
                        user = await interaction.client.users.fetch(actionTaker.executor_id);
                    }

                    let mostAffectedUser = null;
                    if (actionTaker.mostAffectedUser) {
                        try {
                            mostAffectedUser = await interaction.guild.members.fetch(actionTaker.mostAffectedUser);
                        } catch {
                            mostAffectedUser = await interaction.client.users.fetch(actionTaker.mostAffectedUser);
                        }
                    }

                    return {
                        name: `${index + 1}. ${user.tag || user.user.tag} - ${actionTaker.bans + actionTaker.kicks + actionTaker.timeouts} castigos impartidos`,
                        value: `Baneos: ${actionTaker.bans}, Expulsiones: ${actionTaker.kicks}, Aislamientos temporales: ${actionTaker.timeouts}\nUsuario más afectado: ${mostAffectedUser ? mostAffectedUser.tag || mostAffectedUser.user.tag : 'Ninguno'} (${actionTaker.mostAffectedCount} castigos recibidos)`
                    };
                } catch (error) {
                    console.error(`Failed to fetch user ${actionTaker.executor_id}:`, error);
                    return {
                        name: `${index + 1}. Miembro desconocido - ${actionTaker.bans + actionTaker.kicks + actionTaker.timeouts} castigos impartidos`,
                        value: `Baneos: ${actionTaker.bans}, Expulsiones: ${actionTaker.kicks}, Aislamientos temporales: ${actionTaker.timeouts}\nUsuario más afectado: Desconocido (${actionTaker.mostAffectedCount} castigos recibidos)`
                    };
                }
            }));

            const embed = new EmbedBuilder()
                .setColor('#BBFF20')
                .setTitle('_Top 3 Insoportables 🙄_')
                .addFields(topActionTakers)
                .setTimestamp();

            interaction.reply({ embeds: [embed] });
        });
    },
};