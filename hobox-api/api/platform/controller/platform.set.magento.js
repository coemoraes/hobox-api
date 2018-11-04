const common =  require('../../platform/common');
const data = require('../data');
const events =  require('../../../service/event');

module.exports = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;

  const plataform = {
      owner: ownerId,
      plataform: req.body.plataform.plataform,
      settings: req.body.plataform.settings,
      port: 443
  };

  plataform.settings.url_api = plataform.settings.url_api.match(/^\//)? plataform.settings.url_api : '/'+plataform.settings.url_api;

  if(plataform.settings.url &&  plataform.settings.url_api && plataform.settings.username && plataform.settings.password){
    try{
      let result = await db.collection('plataform').updateOneAsync(
        { owner: ownerId, plataform:'magento' },
        { $set: plataform },
        { upsert: true }
      );
      if(result.result.upserted){
        setSyncConfigDefault(result.result.upserted[0]._id);
      }
      events.emit('onAddNewMagentoPlatform', {owner: ownerId});
      return res.json({message:'dados salvos'});
    }catch(err){
      res.status(400).send({message: err.message});
    }
  }else{
    res.status(400).json({
      status: 'fail',
      message: 'dados incompletos'
    });
  }

};

function setSyncConfigDefault(_idPlatform){
  common.setSyncConfig(_idPlatform, data.syncConfigDefault);

}

