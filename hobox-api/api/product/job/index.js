const db = require('../../../service/db');
const agenda = require('../../../service/agenda');
const syncProductsMagento = require('./product.sync');

//define agenda
agenda.define('syncProductsMagento', function(job, done) {
  syncProductsMagento(db);
  done(console.log('update products on hobox'));
});

///start jobs
agenda.on('ready', function() {
  agenda.every('5 minutes', 'syncProductsMagento',{});
  agenda.start();
});
