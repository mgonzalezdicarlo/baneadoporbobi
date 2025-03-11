const { SlashCommandBuilder } = require('@discordjs/builders');
const { EmbedBuilder } = require('discord.js');
const { getUserStatistics } = require('../utils/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('userstats')
        .setDescription('Get statistics for a specific user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to get statistics for')
                .setRequired(true)),
    async execute(interaction) {
        const user = interaction.options.getUser('user');

        getUserStatistics(user.id, async (err, stats) => {
            if (err) {
                return interaction.reply('There was an error retrieving the user statistics.');
            }

            if (!stats) {
                return interaction.reply('No statistics found for this user.');
            }

            const { bans_received, kicks_received, timeouts_received, bans_given, kicks_given, timeouts_given, main_victim, actions_against_main_victim } = stats;

            const received = bans_received + kicks_received + timeouts_received;
            const given = bans_given + kicks_given + timeouts_given;

            const status =  received > given ? true : false;
            const statusText = status ? '👍 Buen ciudadano, ha recibido más castigos que los dados.' : '👎 Mal ciudadano, ha dado más castigos que los que ha recibido.';

            let mainVictimTag = 'None';
            if (main_victim) {
                try {
                    const mainVictimUser = await interaction.client.users.fetch(main_victim);
                    mainVictimTag = `${mainVictimUser.tag} (${actions_against_main_victim} actions)`;
                } catch (error) {
                    console.error(`Failed to fetch main victim user ${main_victim}:`, error);
                    mainVictimTag = 'Unknown';
                }
            }

            const embed = new EmbedBuilder()
                .setColor(status ? '#00FF00' : '#FF0000')
                .setTitle(`_Statistics for ${user.tag}_`)
                .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: 'Bans Received', value: bans_received.toString(), inline: true },
                    { name: 'Kicks Received', value: kicks_received.toString(), inline: true },
                    { name: 'Timeouts Received', value: timeouts_received.toString(), inline: true },
                    { name: 'Bans Given', value: bans_given.toString(), inline: true },
                    { name: 'Kicks Given', value: kicks_given.toString(), inline: true },
                    { name: 'Timeouts Given', value: timeouts_given.toString(), inline: true },
                    { name: 'Main Victim', value: mainVictimTag, inline: false },
                    { name: 'Status', value: statusText, inline: false }
                )

                .setTimestamp();

            interaction.reply({ embeds: [embed] });
        });
    },
};