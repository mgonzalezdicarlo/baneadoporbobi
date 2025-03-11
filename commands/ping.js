const {SlashCommandBuilder} = require("@discordjs/builders");
module.exports = {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('hola digo pong'),
    name: 'ping',
    description: 'Replies with Pong!',
    async execute(interaction) {
        await interaction.reply('Pong!');
    },
};