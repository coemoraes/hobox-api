
const Meli = require('../../../service/mercadolivre');
const parser = require('../parser');
const common = require('./');
const helpers = require('./helpers');
const Product = require('../../product/model');

module.exports = async function(platform, cb){
  let meliObject = undefined;

  if(helpers.isAllowedUpdateProductMercadolivre(platform)){
    try{
      common.sync(platform, async (err,res)=>{ err ? cb(err,null) : await run()});
    }catch(err){
      cb(err.message,null);
    }
  }else{
    cb('Verifique as configurações de sincronização',null);
  }

  async function run(){
    meliObject = await Meli.meli(platform.settings.accessToken, platform.settings.refreshToken);
    let products = await Product.getProductsForUpdate(platform);
    let mappedProducts = parser.itemToMercadolivre(products,platform.mappedAttributes, platform.mappedCategories);
    await sendApi(mappedProducts);

  }

  const AsyncUpdate = async (item) => {
    return await updateInfoItem(item);
  }

  async function sendApi(items){
    await Promise.all(items.map( item => AsyncUpdate(item) ));
    common.sync(platform, async (err,res)=>   cb(null,items));

  }

  async function updateDescriptionItem(item){
    const id = item.id;
    let resultUpdateDescription = await meliObject.putAsync(`/items/${id}/description`,item.description);
    return;
  }

  async function updateInfoItem(item){
    const id = item.id;
    console.log(item);
    await updateDescriptionItem(item); //update description
    delete item['id'];
    delete item['description'];
    delete item['category_id'];
    //delete item['pictures'];
    delete item['shipping'];
    delete item['condition'];
    delete item['status'];
    delete item.available_quantity;
    let idVariation = await getVariationItem(id);
    let resultUpdateItem = null;
    if(idVariation!=null)
      resultUpdateItem = await meliObject.putAsync(`/items/${id}`,{ "variations": [
        {
          id: idVariation,
          price: item.price
        }
      ]});
    else
      resultUpdateItem = await meliObject.putAsync(`/items/${id}`,item);
    console.log('resultUpdateItemMl',resultUpdateItem);
  }

  async function getVariationItem(itemId){
    let itemCurrent = await meliObject.getAsync(`/items/${itemId}`,{});
    if(itemCurrent.variations.length == 1)
      return itemCurrent.variations[0].id;
    return null;
  }

}