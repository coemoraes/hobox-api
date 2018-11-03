const magento = require('../../../service/magento');

module.exports = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  let platform = await db.collection('plataform').findOneAsync({plataform:'magento', owner: ownerId});

  magento(platform).xmlrpc.auto.integrator.test.ping(
    function(err, result){
        if(err){
          res.status(400).send({message:'connection fail'});
        }
        else{
          res.json({message: 'connection ok'});
        }
    }
  );

};