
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
      let platform =  await db.collection('plataform').updateAsync(
        { owner: ownerId, plataform:'magento' },
          plataform,
          { upsert: true }
        );
      res.json('success');
    }catch(err){
      res.status(400).send({message:err.message});
    }
  }else{
    res.status(400).json({
      status: 'fail',
      message: 'dados incompletos'
  });
  }

};