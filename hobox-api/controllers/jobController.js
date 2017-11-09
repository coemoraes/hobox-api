var cron = require('cron');

exports.mercadolivreRefreshToken =  new cron.CronJob({
    cronTime: '* * * * *',
    onTick: function() {
      console.log('job 1 ticked');
    },
    start: true,
    timeZone: 'America/Los_Angeles'
  });
