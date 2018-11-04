const invoiceOrders = require('./order.invoice.magento');
const createOrders = require('./order.create.magento');

const db = require('../../../service/db');
const agenda = require('../../../service/agenda');

//define agenda
agenda.define('invoiceOrdersMagento', function(job, done) {
  invoiceOrders(db);
  done(console.log('invoice orders magento'));
});

agenda.define('createOrdersMagento', function(job, done) {
  createOrders(db);
  done(console.log('create orders magento'));
});


///start jobs
agenda.on('ready', function() {
  agenda.every('20 minute', 'invoiceOrdersMagento',{});
  agenda.start();
});

agenda.on('ready', function() {
  agenda.every('20 minute', 'createOrdersMagento',{});
  agenda.start();
});