const { SlashCommandBuilder } = require('@discordjs/builders');
const { EmbedBuilder } = require('discord.js');
const { getTop3Members } = require('../utils/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('top3bobis')
        .setDescription('Consultá el top 3 de bobis, osea las personas con más expulsiones, baneos y aislamientos temporales.'),
    async execute(interaction) {
        getTop3Members(async (err, members) => {
            if (err) {
                console.error('Error retrieving top action givers:', err);
                return interaction.reply('Hubo un error al buscar a los 3 bobis.');
            }

            if (members.length === 0) {
                return interaction.reply('No hubo miembros encontrados.');
            }

            const topMembers = await Promise.all(members.map(async (member, index) => {
                try {
                    let user;
                    try {
                        user = await interaction.guild.members.fetch(member.user_id);
                    } catch {
                        user = await interaction.client.users.fetch(member.user_id);
                    }
                    return {
                        name: `${index + 1}. ${user.tag || user.user.tag} - ${member.bans + member.kicks + member.timeouts} castigos recibidos`,
                        value: `Baneos: ${member.bans}, Expulsiones: ${member.kicks}, Aislamientos temporales: ${member.timeouts}.`
                    };
                } catch (error) {
                    console.error(`Failed to fetch user ${member.user_id}:`, error);
                    return {
                        name: `${index + 1}. Miembro desconocido - ${member.bans + member.kicks + member.timeouts} castigos recibidos`,
                        value: `Baneos: ${member.bans}, Expulsiones: ${member.kicks}, Aislamientos temporales: ${member.timeouts}.`
                    };
                }
            }));

            const embed = new EmbedBuilder()
                .setColor('#BBFF20')
                .setTitle('_Top 3 Bobis 😩_')
                .addFields(topMembers)
                .setTimestamp();

            interaction.reply({ embeds: [embed] });
        });
    },
};