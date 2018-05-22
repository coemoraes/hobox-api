const data = require('../data');
const mercadolivre = require('../../../service/mercadolivre');


module.exports = async function(req, res){
  let db = req.db;
  const ownerId = req.decoded._id;
  const idClient  = JSON.parse(req.body.plataform._id);
  const emailMl  = req.body.plataform.settings.email;
  let mappingOrderStatus = data.mercadolivreStatus;
  let mappedAttributesDefault = data.mappedAttributesDefault;

  try{
    let platform = await db.collection('plataform').findOneAsync({_id: idClient});
    platform.owner = ownerId;
    platform.mappedOrderStatus = mappingOrderStatus;
    platform.mappedAttributes = mappedAttributesDefault;
    if(platform.settings.email != emailMl)
        return res.status(400).send({message: 'email has alrealdy'})
    try{
    let result  = await db.collection('plataform').updateAsync( {_id: idClient},platform);
        await testConnection(platform) == true ?
            res.json({message: 'updated and conected'})
        :
            res.json({message: 'updated but not connected'})
    }catch(err){
        res.status(400).send({message: err.message})
    }
  }catch(err){
    return res.status(400).send({message: err.message})
  }

};

const testConnection = async function(platform){
    let meli = await mercadolivre.meli(platform.settings.accessToken, platform.settings.refreshToken);
    let result  = await meli.getAsync('/sites/MLB/categories');
    console.log(result);
    return (result.length > 0 ? true : result)
}
