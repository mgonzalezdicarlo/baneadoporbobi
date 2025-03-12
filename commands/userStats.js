const { SlashCommandBuilder } = require('@discordjs/builders');
const { EmbedBuilder } = require('discord.js');
const { getUserStatistics } = require('../utils/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Consulta las estadísticas de un usuario.')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('El usuario que querés consultar.')
                .setRequired(true)),
    async execute(interaction) {
        const user = interaction.options.getUser('user');

        getUserStatistics(user.id, async (err, stats) => {
            if (err) {
                return interaction.reply('Ha habido un error al consultar las estádisticas de este usuario.');
            }

            if (!stats) {
                return interaction.reply('No hay estadísticas para mostrar de este usuario.');
            }

            const { bans_received, kicks_received, timeouts_received, bans_given, kicks_given, timeouts_given, main_victim, actions_against_main_victim } = stats;

            const received = bans_received + kicks_received + timeouts_received;
            const given = bans_given + kicks_given + timeouts_given;

            const status =  received > given ? true : false;
            const statusText = status ? '👍 Buen ciudadano, ha recibido más castigos que los dados.' : '👎 Mal ciudadano, ha dado más castigos que los que ha recibido.';

            let mainVictimTag = 'Ninguna';
            if (main_victim) {
                try {
                    const mainVictimUser = await interaction.client.users.fetch(main_victim);
                    mainVictimTag = `${mainVictimUser.tag} (${actions_against_main_victim} castigos recibidos)`;
                } catch (error) {
                    console.error(`Failed to fetch main victim user ${main_victim}:`, error);
                    mainVictimTag = 'Desconocido';
                }
            }

            const embed = new EmbedBuilder()
                .setColor(status ? '#00FF00' : '#FF0000')
                .setTitle(`Estadísticas para _${user.tag}_`)
                .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                .addFields(
                    {
                        name: 'Castigos recibidos',
                        value: `Baneos: ${bans_received}\nExpulsiones: ${kicks_received}\nAislamientos temporales: ${timeouts_received}`,
                        inline: false
                    },
                    {
                        name: 'Castigos impartidos',
                        value: `Baneos: ${bans_given}\nExpulsiones: ${kicks_given}\nAislamientos temporales: ${timeouts_given}`,
                        inline: false
                    },
                    { name: 'Víctima principal', value: mainVictimTag, inline: false },
                    { name: 'Estado', value: statusText, inline: false }
                )

                .setTimestamp();

            interaction.reply({ embeds: [embed] });
        });
    },
};