const {SlashCommandBuilder} = require("@discordjs/builders");
module.exports = {
    data: new SlashCommandBuilder()
        .setName('hola')
        .setDescription('Saluda al bot!'),
    name: 'hola',
    description: 'Saluda al bot!',
    async execute(interaction) {
        await interaction.reply(`Hola <@${interaction.user.id}>, todo bien??`);
    },
};