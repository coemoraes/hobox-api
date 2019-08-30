const Agenda = require('agenda');
const db = require('../db/');

//agenda
const mongoConnectionString = 'mongodb://localhost:27017/agenda';
const agenda = new Agenda({db: {address: mongoConnectionString}});

module.exports =  agenda;