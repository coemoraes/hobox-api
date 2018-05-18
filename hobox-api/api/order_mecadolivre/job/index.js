
const sync = require('./order.sync');
const db = require('../../../service/db');
const agenda = require('../../../service/agenda');
const mercadolivreCredentials = require('../../../service/mercadolivre').credentials;

//define agenda
agenda.define('getOrdersFromMercadoLivre', function(job, done) {
  sync(db, mercadolivreCredentials);
  done(console.log('entrou'));
});

///start jobs
agenda.on('ready', function() {
  agenda.every('15 minute', 'getOrdersFromMercadoLivre',{variable:'teste'});
  agenda.start();
});