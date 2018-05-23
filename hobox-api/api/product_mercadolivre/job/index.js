
const productSync = require('./product.sync');
const db = require('../../../service/db');
const agenda = require('../../../service/agenda');

//define agenda
agenda.define('getProductsFromMercadoLivre', function(job, done) {
  productSync(db);
  done(console.log('get Products ML'));
});

///start jobs
agenda.on('ready', function() {
  agenda.every('15 minute', 'getProductsFromMercadoLivre',{variable:'teste'});
  agenda.start();
});