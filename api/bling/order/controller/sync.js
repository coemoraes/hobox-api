const common = require('../common');
const helper = require('../helper');

module.exports = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;

  try{
    /* let platform = await db.collection('plataform').findOneAsync({ plataform: 'bling', owner: ownerId });
    if(!platform){
      res.status(400).send({message: 'There is not Bling platform'});
    }
     common.sync(platform,cb) */
     let response  = await common.sync();
     response = response.retorno.pedidos.map(e=>helper.parser(e,ownerId));
     return res.json(response);
  }
  catch(err){
    res.status(400).send({message: err.message});
  }
  function cb(error,result){
      if(error)
        res.status(400).send({message: error});
      else
        res.json(result);
  }

};

