const mercadolivre = require('../../../service/mercadolivre');
const syncLog = require('../../../service/syncLog');
const parser = require('../parser');

module.exports = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  let selectedProductsSkus = req.body.productList;
  const configuration = req.body.configuration;
  let mappedMarketplace = await db.collection('plataform').findOneAsync({plataform: 'mercadolivre', owner: ownerId});
  let mappedCategories = mappedMarketplace.mappedCategories;
  let products = await db.collection('product').find({sku:{ $in: selectedProductsSkus }, owner: ownerId}).toArrayAsync();
  let itemsMapped = parser.itemToMercadolivre(products,mappedMarketplace.mappedAttributes,mappedCategories,configuration);
  let meli = await mercadolivre.meli(mappedMarketplace.settings.accessToken, mappedMarketplace.settings.refreshToken);

  sendApi(itemsMapped, meli);

  async function sendApi(items, meliObject){
    items.forEach(async item => {
      console.log(item);
      let result = await meliObject.postAsync(`/items/`,item);
      let params={
        resource:'product',
        id: item.seller_custom_field,
        message: result.message,
        cause: result.cause,
        platform:'mercadolivre',
        dateTimeStart: new Date(),
        dateTimeEnd: new Date(),
        status: result.id ? 'success':'fail',
        ownerId: ownerId
    };
      syncLog(params);
      res.json(result);
    });
  }

};