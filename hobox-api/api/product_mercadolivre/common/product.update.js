
const Meli = require('../../../service/mercadolivre');
const db = require('../../../service/db');
const parser = require('../parser');

module.exports = async function(platform, cb){
  try{
    let meliObject = await Meli.meli(platform.settings.accessToken, platform.settings.refreshToken);
    let products = await getProductsForUpdate();
    let mappedProducts = parser.itemToMercadolivre(products,platform.mappedAttributes, platform.mappedCategories);

    //console.log('Products',products);

   // console.log('MappedProducts',mappedProducts);
    sendApi(mappedProducts,meliObject);
  }catch(err){
    cb(err.message,null);
  }

  async function getProductsForUpdate(){
    //console.log('a',platform.settings.seller);

    let listProduct =  await db.collection('product').find(
     {
      owner: platform.owner,
      'marketplaces.mercadolivre': { $exists: true },
      "marketplaces.mercadolivre.seller_id": platform.settings.seller

     }

     /*  $and: [
        { "marketplaces.mercadolivre": { $exists: true }},
        { "marketplaces.mercadolivre.seller_id": platform.settings.seller}
      //lastModified:{ $gte: 'marketplaces[mercadolivre].last_updated' }
      ] */
      /* $and: [
        { 'sync.mercadolivre': { $exists: true } },
        { lastModified:{ $gte: 'sync.mercadolivre' } }
      ] */

    ).toArrayAsync();

    //console.log( 'list',listProduct);
    return listProduct.filter(obj => filterBydate(obj) );

    function filterBydate(obj){
      if(obj.marketplaces.mercadolivre.last_updated < obj.lastModified.toISOString()){
        console.log(obj.marketplaces.mercadolivre.last_updated, obj.lastModified.toISOString());
        return obj;
      }
    }
  }

  async function sendApi(items, meliObject){
    await items.forEach(async item => {
      const id = item.id;
      delete item['id'];
      await meliObject.putAsync(`/items/${id}/description`,item.description);
      delete item['description'];
      await meliObject.putAsync(`/items/${id}`,item);
      //confirmUpdate(resultUpdateDescription);
      //confirmUpdate(resultUpdateItem);
    });
    cb(null,items);

  }

  function confirmUpdate(result){
    //console.log('result',result);

  }



}