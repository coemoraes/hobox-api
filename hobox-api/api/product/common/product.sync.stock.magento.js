const magento = require('../../../service/magento');
const db = require('../../../service/db');
const logger = require('../../../service/winston');
const syncLog = require('../../../service/syncLog');

module.exports = async function(platform, cb){

  if(isAllowedReceiveStockFromMagento(platform)){
      const ownerId =  platform.owner;
      let products = await db.collection('product').find({ owner: ownerId }).toArrayAsync();
      let productsIds = products.map(product =>  { return product.id; });
      magento(platform).xmlrpc.auto.catalog.product.stock.list(
          productsIds,
          async function(err, result){
              if(err)
                cb(err,null);
              else{
                  await updateStock(result, ownerId);
                  setLastTimeSyncAction();
                  cb(null,'ok');
              }
          }
      );
  }

  async function setLastTimeSyncAction(){
    await db.collection('plataform').updateAsync(
      { _id: platform._id},
      { $set : {'syncConfig.stock.receive.lastModified': new Date() }  },
      { upsert: false }
    );
  }


  function isAllowedReceiveStockFromMagento(platform){
    return platform.syncConfig && platform.syncConfig.stock.receive.value;
  }

  async function updateStock(result, ownerId){
      result.map(async (product) => {
        try{
            let current = await db.collection('product').updateAsync(
                { id: product.product_id, owner: ownerId },
                { $set : { qty: parseInt(product.qty) } },
                { upsert: false }
            );

            if(current.result.nModified > 0 || current.result.upserted){
                logger.info({message: 'updated', meta:{resource:'stock', origin:'magento', destiny:'hobox', status: 'success', owner: ownerId, action:'update stock' } });
                syncLog.log({origin: 'magento', destiny:'hobox',id: product.id, resource:'stock', status:'success', owner: ownerId, message:'stock updated'});
            }
        }catch(err){
            logger.error({message: err, meta:{resource:'stock', origin:'magento', destiny:'hobox', status: 'error', owner: ownerId, action:'update stock' } })
        }
      });
  }

}
