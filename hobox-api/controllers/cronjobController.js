var cron = require('cron');
const meli = require('mercadolibre');
var fs = require('fs');



exports.mercadolivreRefreshToken =  function(db, mercadolivreCredentials){
  return new cron.CronJob({
      cronTime: '0 0 5 * *',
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
                  if(!err && result.status == 400)
                    fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() + ' - ' + 'RefreshToken'+' - ' + plataform.settings.nickname + ' - '+ result.message + '\n');
                });
              });
          }
        });      
      }
    });
};
