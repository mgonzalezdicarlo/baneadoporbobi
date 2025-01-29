const db = require('../src/database');

const { Client, GatewayIntentBits } = require('discord.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config(); // Load environment variables

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds, // Allows interaction with guilds
        GatewayIntentBits.GuildMembers, // Required for detecting kicks
        GatewayIntentBits.GuildModeration // Required for fetching audit logs
    ]
});

// Load events dynamically
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
    const event = require(path.join(eventsPath, file));
    client.on(event.name, (...args) => event.execute(...args));
}

// Login the bot
client.once('ready', () => {
    console.log(`✅ Bot is online as ${client.user.tag}`);
});

client.login(process.env.BOT_TOKEN);
