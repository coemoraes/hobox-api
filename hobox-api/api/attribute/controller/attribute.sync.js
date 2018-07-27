const logger = require('../../../service/winston');
const magento = require('../../../service/magento');


module.exports = async function(req, res){
  let db = req.db;
  categories = [];
  const ownerId = req.decoded._id;


  let platform =  await  db.collection('plataform').findOneAsync({ owner: ownerId, plataform:'magento' });


  magento(platform).xmlrpc.auto.integrator.product.listAllAttributes(
     function(err, result){
        if(err)
          callback(err.message,null);
        else{
          console.log(result);
          save(result);
        }
      }
  );

  function save(currentAttributes){
    db.collection('attribute').update(
      { owner: ownerId },
      { $set: { attributes: currentAttributes } },
      { upsert: true },
      function(err, result) {
        if(err){
          logger.error({message: err, meta:{resource:'attribute', origin:'hobox', destiny:'hobox', owner: ownerId, action:'sync default attributes' } });
        }else
          return res.json('synced');
      }
    );
  }

};