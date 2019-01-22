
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

  async function sendApi(items){
    await Promise.all(items.map(async (item) => await updateInfoItem(item)));
    common.sync(platform, async (err,res)=>   cb(null,items));

  }

  async function updateDescriptionItem(item){
    const id = item.id;
    let resultUpdateDescription = await meliObject.putAsync(`/items/${id}/description`,item.description);
    return;
  }

  async function updateInfoItem(item){
    const id = item.id;
    updateDescriptionItem(item); //update description
    delete item['id'];
    delete item['description'];
    delete item.available_quantity;
    let resultUpdateItem = await meliObject.putAsync(`/items/${id}`,item);
  }

}