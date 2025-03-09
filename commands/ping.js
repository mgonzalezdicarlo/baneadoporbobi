module.exports = {
    name: 'hola',
    description: 'hola',
    execute(message, args) {
        const authorId = message.author.id;
        message.channel.send(`hola <@${authorId}>, aquí estamos...`);
        console.log(`hola enviado a ${authorId}`);
    },
};