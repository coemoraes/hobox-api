var cron = require('cron');
const meli = require('mercadolibre');



exports.mercadolivreRefreshToken =  function(db, mercadolivreCredentials){
  return new cron.CronJob({
      cronTime: '* * * * *',
      start: true,
      onTick: function() {
        db.collection('plataform').find({plataform: 'mercadolivre'}).toArray(function(err, plataforms) {
          if (err) {
              res.status(400).send(err);
          }else {
              plataforms.map( function(plataform){
              var meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, plataform.settings.accessToken,plataform.settings.refreshToken);
              meliObject.refreshAccessToken(
                function(err, result){
                  console.log(err, result);
                });
              });
          }
        });      
      }
    });
};
