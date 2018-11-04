const logger = require('../../../service/winston');
const magento = require('../../../service/magento');
const db = require('../../../service/db');

module.exports = async function(ownerId,callback = function(err,res){}){

let platform =  await  db.collection('plataform').findOneAsync({ owner: ownerId, plataform:'magento' });

  magento(platform).xmlrpc.auto.integrator.product.listAllAttributes(
     function(err, result){
        if(err){
          callback({message:'Problema ao conectar com Magento'},null);
        }
        else{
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
          logger.error({message: err, meta:{resource:'attribute', origin:'magento', destiny:'hobox', owner: ownerId, action:'sync attributes' } });
        }else
          callback(null,'synced');
      }
    );
  }

};