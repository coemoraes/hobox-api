
const User = require('./userModel');
const agenda = require('../../service/agenda');

//define agenda para apagar dados de usuario excluido em Hobox
agenda.define('hardDeleteAccount', function(job, done) {
  User.hardDeleteAccount();
  done(console.log('Hard Deleted executed'));
});

///start jobs
agenda.on('ready', function() {
  agenda.every('one day', 'hardDeleteAccount',{});
  agenda.start();
});

