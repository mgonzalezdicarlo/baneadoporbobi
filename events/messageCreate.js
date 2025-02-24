module.exports = {
    name: 'messageCreate',
    execute(message, client, prefix) {
        //console.log(`\n📩  Received message: ${message.content}`); // Log the received message
        //console.log(`👤  Message author: ${message.author.tag}`); // Log the message author

        if (message.author.bot) {
            //console.log('🤖  Message is from a bot, ignoring.');
            return;
        }

        if (!message.content.startsWith(prefix)) {
            //console.log('❌  Message does not start with the prefix.');
            return;
        }

        const args = message.content.slice(prefix.length).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();

        console.log(`\n✔️  Command identified: ${commandName}`); // Log the identified command

        if (!client.commands.has(commandName)) {
            console.log('❌  Command not found.');
            return;
        }

        const command = client.commands.get(commandName);

        try {
            command.execute(message, args);
            console.log(`✔️  Command executed: ${commandName}`); // Log the command execution
        } catch (error) {
            console.error(error);
            message.reply('There was an error trying to execute that command!');
        }
    },
};