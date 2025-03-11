const { SlashCommandBuilder } = require('@discordjs/builders');
const { EmbedBuilder } = require('discord.js');
const { getTop3Members } = require('../utils/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('top3')
        .setDescription('Get the top 3 most banned, kicked, or timeouted members'),
    async execute(interaction) {
        getTop3Members(async (err, members) => {
            if (err) {
                return interaction.reply('There was an error retrieving the top members.');
            }

            if (members.length === 0) {
                return interaction.reply('No members found.');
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
                        name: `${index + 1}. ${user.tag || user.user.tag}`,
                        value: `Bans: ${member.bans}, Kicks: ${member.kicks}, Timeouts: ${member.timeouts}`
                    };
                } catch (error) {
                    console.error(`Failed to fetch user ${member.user_id}:`, error);
                    return {
                        name: `${index + 1}. Unknown User`,
                        value: `Bans: ${member.bans}, Kicks: ${member.kicks}, Timeouts: ${member.timeouts}`
                    };
                }
            }));

            const embed = new EmbedBuilder()
                .setColor('#BBFF20')
                .setTitle('Top 3 Bobis')
                .addFields(topMembers)
                .setTimestamp();

            interaction.reply({ embeds: [embed] });
        });
    },
};