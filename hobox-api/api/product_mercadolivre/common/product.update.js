
const Meli = require('../../../service/mercadolivre');
const db = require('../../../service/db');
const parser = require('../parser');
const common = require('./');

module.exports = async function(platform, cb){

  if(isAllowedUpdateProductMercadolivre(platform)){
    try{
      common.sync(platform, async (err,res)=>{ err ? cb(err,null) : await run()});
    }catch(err){
      cb(err.message,null);
    }
  }else{
    cb('Verifique as configurações de sincronização',null);
  }


  function isAllowedUpdateProductMercadolivre(platform){
    return platform.syncConfig && platform.syncConfig.product.send.value;

  }

  async function run(){
    let meliObject = await Meli.meli(platform.settings.accessToken, platform.settings.refreshToken);
    let products = await getProductsForUpdate();
    let mappedProducts = parser.itemToMercadolivre(products,platform.mappedAttributes, platform.mappedCategories);
    await sendApi(mappedProducts,meliObject);

  }

  async function getProductsForUpdate(){
    let listProduct =  await db.collection('product').find(
     {
      owner: platform.owner,
      'marketplaces.mercadolivre': { $exists: true },
      "marketplaces.mercadolivre.seller_id": platform.settings.seller
     }
    ).toArrayAsync();

    return listProduct.filter(obj => filterBydate(obj) );

    function filterBydate(obj){
      if(obj.marketplaces.mercadolivre.last_updated < obj.lastModified.toISOString()){
        return obj;
      }
    }
  }

  async function sendApi(items, meliObject){
    await items.forEach(async item => {
      const id = item.id;
      delete item['id'];
      let resultUpdateDescription = await meliObject.putAsync(`/items/${id}/description`,item.description);
      delete item['description'];
      let resultUpdateItem = await meliObject.putAsync(`/items/${id}`,item);
      confirmUpdate(resultUpdateDescription);
      confirmUpdate(resultUpdateItem);
    });

    cb(null,items);

  }

  function callbackGetProductsML(err, res){
    console.log('callbackGetProductsML',err,res);
  }

  function confirmUpdate(result){
    console.log('result',result);

  }



}