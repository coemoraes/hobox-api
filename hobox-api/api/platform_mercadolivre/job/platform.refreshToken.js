const meli = require('mercadolibre');
let Promise = require("bluebird");
const syncLog = require('../../../service/syncLog');
const cron = require('cron');
var fs = require('fs');

//refresh token mercado livre
module.exports =  function(db, mercadolivreCredentials){

    return new cron.CronJob({
        cronTime: '0 */2 * * *',
        start: true,
        onTick: function() {
          db.collection('plataform').find({plataform: 'mercadolivre'}).toArray(
            function(err, plataforms) {
              if (err) {
                  console.log(err);
              }else {
                  plataforms.map(
                    function(plataform){
                      var meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, plataform.settings.accessToken,plataform.settings.refreshToken);
                      meliObject.refreshAccessToken(
                        function(err, result){
                          if(!err && result.refresh_token){
                            fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() + ' - ' + 'RefreshToken'+' - ' + plataform.settings.nickname + ' - '+ result.user_id + '\n');
                            updateAccessToken(db, plataform._id, result.refresh_token,result.access_token);
                          }
                          else
                            fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() + ' - ' + 'RefreshToken'+' - ' + plataform.settings.nickname + ' - '+ err.message + '\n');
                        });
                      }
                  );
              }
            }
          );
        }
      });

      function updateAccessToken(db, plataformId, refreshToken, accessToken){
          console.log(plataformId,refreshToken, accessToken );
          db.collection('plataform').update(
            {_id: plataformId},
            {
              $set: {
                "settings.refreshToken": refreshToken,
                "settings.accessToken": accessToken
              }
            },
            function(err, result){
                if(err)
                    return fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() +' error'+ '\n');
                else{
                    return  fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() +' saved'+ '\n');
                }
            }
          );
      };

  };