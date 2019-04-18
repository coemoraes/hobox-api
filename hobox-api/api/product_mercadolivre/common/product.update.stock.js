
const Meli = require('../../../service/mercadolivre');
const parser = require('../parser');
const common = require('./');
const helpers = require('./helpers');
const Product = require('../../product/model');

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
    await updateStockItem(item);
    return await updateStatusItem(item);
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

  async function updateStockItem(item){
    const stock = item.available_quantity;
    const id = item.id;
    let resultUpdateStockItem = await meliObject.putAsync(`/items/${id}`,{"available_quantity": stock});
    return;
  }

  async function updateStatusItem(item){
    const status = item.available_quantity > 1 ? "active" : "paused";
    let resultUpdateStatusItem = await meliObject.putAsync(`/items/${item.id}`,{"status": status});
    return;
  }

}