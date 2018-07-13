
const Meli = require('../../../service/mercadolivre');
const db = require('../../../service/db');
const parser = require('../parser');

module.exports = async function(platform, cb){
  console.log('emtrpi');
  try{
    let meliObject = await Meli.meli(platform.settings.accessToken, platform.settings.refreshToken);
    let products = await getProductsForUpdate();
    let mappedProducts = parser.itemToMercadolivre(products,platform.mappedAttributes, platform.mappedCategories);

    //console.log('Products',products);

    console.log('MappedProducts',mappedProducts);
    //sendApi(products,meliObject);
  }catch(err){
    cb(err.message,null);
  }

  async function getProductsForUpdate(){
    let listProduct =  await db.collection('product').find(
     {
      owner: platform.owner,
      $and: [
        { "marketplaces.mercadolivre": { $exists: true }},
        { 'marketplaces.mercadolivre.seller_id': platform.settings.seller }
      //lastModified:{ $gte: 'marketplaces[mercadolivre].last_updated' }
      ]
      /* $and: [
        { 'sync.mercadolivre': { $exists: true } },
        { lastModified:{ $gte: 'sync.mercadolivre' } }
      ] */
      }
    ).toArrayAsync();

    //console.log( 'list',listProduct);
    return listProduct;
  }

  async function sendApi(items, meliObject){
    items.some(async item => {
      let result = await meliObject.putAsync(`/items/${item.id}`,item);
      confirmUpdate(result);
      return true;

    });
    cb(null,items);

  }

  function confirmUpdate(result){
    console.log('result',result);

  }



}