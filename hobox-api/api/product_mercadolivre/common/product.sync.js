const syncLog = require('../../../service/syncLog');
const Meli = require('../../../service/mercadolivre');
const db = require('../../../service/db');
const logger = require('../../../service/winston');

module.exports = async function(platform, cb){
  const ownerId = platform.owner;
  let meliObject;
  const sellerId = platform.settings.seller;
  const pageSize = 100;
  let itemsTotal = 100;
  let skusMeli = [];

  try{
    meliObject = await Meli.meli(platform.settings.accessToken, platform.settings.refreshToken);
  }catch(err){
    logger.error({message: err, meta:{resource:'product', origin:'mercadolivre', destiny:'hobox',seller :sellerId, owner: ownerId, action:'meli.get.products' } });
    return cb(err,null);
  }

  for(let i=0; i<itemsTotal; i=i+pageSize){
    let items = await meliObject.getAsync(`/users/${sellerId}/items/search`,{limit: pageSize, offset:i});
    itemsTotal = items.paging.total;
    items.results.map(async item => await getDetailsAboutItem(item));
  }

  clear();
  return cb(null,'success');

  async function getDetailsAboutItem(item){
    try{
      let itemCurrent = await meliObject.getAsync(`/items/${item}`,{});
      saveItem(itemCurrent);
    }catch(err){
      logger.error({message: err, meta:{resource:'product', origin:'mercadolivre', destiny:'hobox',seller: sellerId, owner: ownerId, action:'meli.get.product' } });
      console.log('getDetailsAboutItem',err);
    }
  }

  async function saveItem(item){
    try{
      skusMeli.push(item.seller_custom_field);
      await db.collection('product').updateAsync(
        { owner: ownerId, sku: item.seller_custom_field },
        { $set: {"marketplaces.mercadolivre": item} },
        { upsert: false }
      );
    }catch(err){
      logger.error({message: err, meta:{resource:'product', origin:'mercadolivre', destiny:'hobox', seller: sellerId, owner: ownerId, action:'save product' } });
    }
  }

  async function clear(){
    console.log('skus', skusMeli);
    try {
     let result =  await db.collection('product').updateManyAsync(
        { owner: ownerId, sku:  { $nin: skusMeli } },
        { $unset: {"marketplaces.mercadolivre": null} }
      );
      logger.info(skusMeli);
     //console.log('result clear',result);
    }catch (e) {
      console.log('clear error',e);
    }

  }

}