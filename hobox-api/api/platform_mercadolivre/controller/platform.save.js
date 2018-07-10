const data = require('../data');
const mercadolivre = require('../../../service/mercadolivre');
const common = require('../../platform/common');


module.exports = async function(req, res){
  let db = req.db;
  const ownerId = req.decoded._id;
  const idClient  = JSON.parse(req.body.plataform._id);
  const syncOrdersFrom =  req.body.plataform.settings.syncOrdersFrom;
  const mappingOrderStatus = data.mercadolivreStatus;
  const mappedAttributesDefault = data.mappedAttributesDefault;

  try{
    let platform = await db.collection('plataform').findOneAsync(
        {
          _id: idClient,
          $or: [{owner: ownerId},{owner:''}]
        }
    );
    platform.owner = ownerId;
    platform.mappedOrderStatus = mappingOrderStatus;
    platform.mappedAttributes = mappedAttributesDefault;
    platform.settings.syncOrdersFrom = syncOrdersFrom ? syncOrdersFrom : new Date();

    try{
        let result  = await db.collection('plataform').updateAsync({_id: idClient}, platform);
        if(result.result.upserted || !platform.syncConfig)
            setSyncConfigDefault(idClient);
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
    return (result.length > 0 ? true : result)
}


function setSyncConfigDefault(idPlatform){
    common.setSyncConfig(idPlatform,data.syncConfigDefault);

}
