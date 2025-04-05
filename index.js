const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, Collection, Partials } = require('discord.js');
const { token, prefix } = require('./config.json');
const { createTables, closeDatabase } = require('./utils/db.js');
const { getTimestamp } = require('./utils/customFunctions.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildBans,
    ],
    partials: [
        Partials.Message,
        Partials.Channel,
        Partials.GuildMember,
        Partials.Reaction,
    ],
});

client.commands = new Collection();
const commandFiles = fs.readdirSync(path.join(__dirname, 'commands')).filter(file => file.endsWith('.js'));


// Load all command files
for (const file of commandFiles) {
    const command = require(path.join(__dirname, 'commands', file));
    if (command.data && command.execute) {
        client.commands.set(command.data.name, command);
        console.log(`Loaded command: ${command.data.name}`);
    } else {
        console.warn(`❌ Failed to load command file: ${file}`);
    }
}

const eventFiles = fs.readdirSync(path.join(__dirname, 'events')).filter(file => file.endsWith('.js'));

// Load all event files
for (const file of eventFiles) {
    const event = require(path.join(__dirname, 'events', file));
    if (event && event.name) {
        if (event.once) {
            client.once(event.name, (...args) => event.execute(...args, client, prefix));
        } else {
            client.on(event.name, (...args) => event.execute(...args, client, prefix));
        }
        console.log(`Loaded event: ${event.name}`);
    } else {
        console.warn(`❌ Failed to load event file: ${file}`);
    }
}

// Listen for slash commands
client.on('interactionCreate', async interaction => {
    if (!interaction.isCommand()) return;

    const command = client.commands.get(interaction.commandName);

    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        await interaction.reply({ content: 'There was an error while executing this command!', ephemeral: true });
    }
});

// Login to Discord with your app's token
client.once('ready', () => {
    console.log(`\n✅ [${getTimestamp()}] Logged in as ${client.user.tag}`);
    createTables(); // Create tables when the bot starts
});

client.login(token).catch(err => {
    console.error('\n❌ Failed to login:', err);
});

// Handle process termination to close the database connection gracefully
process.on('SIGINT', () => {
    closeDatabase();
    process.exit();
});