
const sync = require('./order.sync');
const db = require('../../../service/db');
const agenda = require('../../../service/agenda');

//define agenda
agenda.define('getOrdersFromMercadoLivre', function(job, done) {
  sync(db);
  done(console.log('entrou'));
});

///start jobs
agenda.on('ready', function() {
  agenda.every('20 minute', 'getOrdersFromMercadoLivre',{variable:'teste'});
  agenda.start();
});