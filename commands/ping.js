module.exports = {
    name: 'hola',
    description: 'hola',
    execute(message, args) {
        message.channel.send('hola estoy vivo');
        console.log('hola enviado');
    },
};