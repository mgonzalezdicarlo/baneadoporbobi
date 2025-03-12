const fs = require('fs');
const path = require('path');
const { PermissionsBitField } = require('discord.js');
const {SlashCommandBuilder} = require("@discordjs/builders");
const configPath = path.join(__dirname, '../channelConfig.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setchannel')
        .setDescription('Configurá el canal para las notificaciones.')
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Seleccioná el canal para las notificaciones.')
                .setRequired(true)),
    async execute(interaction) {
        // Check if the user has the proper permissions
        if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
            return interaction.reply('No tenés permisos para configurar este canal.');
        }

        const channel = interaction.options.getChannel('channel');

        console.log(`\nReceived channel ID: ${channel.id}`); // Log the received channel ID
        console.log(`Found channel: ${channel.name}`); // Log the channel name if found
        console.log(`Channel type: ${channel.type}`); // Log the channel type if found

        // Check if a channel is mentioned
        if (!channel) {
            return interaction.reply('Por favor mencioná un canal válido.');
        }

        // Read the existing config file or create a new one if it doesn't exist
        let config = {};
        if (fs.existsSync(configPath)) {
            config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        } else {
            fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
        }

        // Update the config with the new channel ID for the guild
        config[interaction.guild.id] = channel.id;
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
        const embed = {
            color: 0xBBFF20,
            title: 'Canal de notificaciones configurado 🫡',
            description: `El canal de notificaciones ahora es <#${channel.id}>.`,
            timestamp: new Date(),
        };
        interaction.reply({ embeds: [embed] });

        // Log the updated configuration for debugging
        console.log('Updated configuration:', config);
    },
};