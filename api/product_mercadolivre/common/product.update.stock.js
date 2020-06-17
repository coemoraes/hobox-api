
const Meli = require('../../../service/mercadolivre');
const parser = require('../parser');
const common = require('./');
const helpers = require('./helpers');
const Product = require('../../product/model');
const logger = require('../../../service/winston');
const syncLog = require('../../../service/syncLog');

module.exports = async function(platform, cb){
  let meliObject = undefined;

  if(helpers.isAllowedUpdateStockProductMercadolivre(platform)){
    try{
      common.sync(platform, async (err,res)=>{ err ? cb(err,null) : await run()});
    }catch(err){
      cb(err.message,null);
    }
  }else{
    cb('Verifique as configurações de sincronização',null);
  }

  const asyncUpdateStockAndStatus = async (item) => {     
    if(item.available_quantity != undefined){
      await updateStockItem(item);
      return await updateStatusItem(item);
    }
    else
      return;
  }

  async function run(){
    meliObject = await Meli.meli(platform.settings.accessToken, platform.settings.refreshToken);
    let products = await Product.getProductsForUpdate(platform);
    let mappedProducts = parser.itemToMercadolivre(products,platform.mappedAttributes, platform.mappedCategories);
    await sendApi(mappedProducts);
  }

  async function sendApi(items){
    await Promise.all(items.map(item => asyncUpdateStockAndStatus(item)));
    common.sync(platform, async (err,res)=>cb(null,items));
  }

  async function getVariationItem(itemId){
    let itemCurrent = await meliObject.getAsync(`/items/${itemId}`,{});
    if(itemCurrent.variations.length == 1)
      return itemCurrent.variations[0].id;
    return null;
  }

  async function updateStockItem(item){
    const stock = item.available_quantity;
    const id = item.id;
    let idVariation = await getVariationItem(id);
    let resultUpdateStockItem = null;
    if(idVariation!=null)
      resultUpdateStockItem = await meliObject.putAsync(`/items/${id}/variations/${idVariation}`,{"available_quantity": stock});
    else
      resultUpdateStockItem = await meliObject.putAsync(`/items/${id}`,{"available_quantity": stock});
    if(resultUpdateStockItem.error){
      logger.error({message: resultUpdateStockItem.cause[0].message, meta:{resource:'stock', origin:'hobox', destiny:'mercadolivre', status: 'error', owner: platform.owner, action:'update stock' } })
      syncLog.log({origin: 'hobox', destiny:'mercadolivre',id: item.seller_custom_field, resource:'stock', status:'error', owner: platform.owner, message: resultUpdateStockItem.cause[0].message})
    }else{
      syncLog.log({origin: 'hobox', destiny:'mercadolivre',id: item.seller_custom_field, resource:'stock', status:'success', owner: platform.owner, message:'stock updated'})
      logger.info({message:'stock updated', meta:{resource:'stock', origin:'hobox', id: item.seller_custom_field, action:'update', destiny:'mercadolivre', owner: platform.owner} } );
    }
    return;
  }

  async function updateStatusItem(item){
    const status = item.available_quantity > 1 ? "active" : "paused";
    let resultUpdateStatusItem = null;
    /*let idVariation = await getVariationItem(item.id);
    if(idVariation!=null)
      resultUpdateStatusItem = await meliObject.putAsync(`/items/${item.id}/variations/${idVariation}`,{"status": status});
    else */
      resultUpdateStatusItem = await meliObject.putAsync(`/items/${item.id}`,{"status": status});
    if(resultUpdateStatusItem.error){
      logger.error({message: resultUpdateStatusItem.cause[0].message, meta:{resource:'product', origin:'hobox', destiny:'mercadolivre', status: 'error', owner: platform.owner, action:'update status' } })
      syncLog.log({origin: 'hobox', destiny:'mercadolivre',id: item.seller_custom_field, resource:'product', status:'error', owner: platform.owner, message: resultUpdateStatusItem.cause[0].message})
    }else{
      syncLog.log({origin: 'hobox', destiny:'mercadolivre',id: item.seller_custom_field, resource:'product', status:'success', owner: platform.owner, message:'status updated'})
      logger.info({message:'status updated', meta:{resource:'product', origin:'hobox', id: item.seller_custom_field, action:'update status', destiny:'mercadolivre', owner: platform.owner} } );
    }
    return;
  }

}