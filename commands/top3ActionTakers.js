const { SlashCommandBuilder } = require('@discordjs/builders');
const { EmbedBuilder } = require('discord.js');
const { getTop3ActionTakers } = require('../utils/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('top3actiontakers')
        .setDescription('Get the top 3 users who have kicked, banned, or timed out others the most'),
    async execute(interaction) {
        getTop3ActionTakers(async (err, actionTakers) => {
            if (err) {
                console.error('Error retrieving top action takers:', err);
                return interaction.reply('There was an error retrieving the top action takers.');
            }

            if (actionTakers.length === 0) {
                return interaction.reply('No action takers found.');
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
                        name: `${index + 1}. ${user.tag || user.user.tag}`,
                        value: `Bans: ${actionTaker.bans}, Kicks: ${actionTaker.kicks}, Timeouts: ${actionTaker.timeouts}\nMost affected user: ${mostAffectedUser ? mostAffectedUser.tag || mostAffectedUser.user.tag : 'None'} (${actionTaker.mostAffectedCount} times)`
                    };
                } catch (error) {
                    console.error(`Failed to fetch user ${actionTaker.executor_id}:`, error);
                    return {
                        name: `${index + 1}. Unknown User`,
                        value: `Bans: ${actionTaker.bans}, Kicks: ${actionTaker.kicks}, Timeouts: ${actionTaker.timeouts}\nMost affected user: Unknown (${actionTaker.mostAffectedCount} times)`
                    };
                }
            }));

            const embed = new EmbedBuilder()
                .setColor('#BBFF20')
                .setTitle('Top 3 Action Takers')
                .addFields(topActionTakers)
                .setTimestamp();

            interaction.reply({ embeds: [embed] });
        });
    },
};