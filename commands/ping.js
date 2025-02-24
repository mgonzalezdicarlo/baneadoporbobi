module.exports = {
    name: 'test',
    description: 'test',
    execute(message, args) {
        message.channel.send('hola estoy vivo');
        console.log('mensaje enviado');
    },
};