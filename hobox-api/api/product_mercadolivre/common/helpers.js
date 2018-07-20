const db = require('../../../service/db');

exports.getProductsForUpdate = async function (platform){
  let listProduct =  await db.collection('product').find(
   {
    owner: platform.owner,
    'marketplaces.mercadolivre': { $exists: true },
    "marketplaces.mercadolivre.seller_id": platform.settings.seller
   }
  ).toArrayAsync();
  return listProduct.filter(obj => filterBydate(obj) );

  async function filterBydate(obj){
    if(obj.marketplaces.mercadolivre.last_updated < obj.lastModified.toISOString()){
      return obj;
    }
  }
};

exports.isAllowedUpdateProductMercadolivre = function (platform){
  return platform.syncConfig && platform.syncConfig.product.send.value;

};

exports.isAllowedUpdateStockProductMercadolivre = function (platform){
  return platform.syncConfig && platform.syncConfig.stock.send.value;

}
