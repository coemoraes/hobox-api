const mercadolivre = require('../../../service/mercadolivre');
const syncLog = require('../../../service/syncLog');
const parser = require('../parser');
const logger = require('../../../service/winston');


module.exports = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  let selectedProductsSkus = req.body.productList;
  const configuration = req.body.configuration;
  let mappedMarketplace = await db.collection('plataform').findOneAsync({plataform: 'mercadolivre', owner: ownerId});
  let selleId;
  if(mappedMarketplace){
    sellerId = mappedMarketplace.settings.seller;
    let mappedCategories = mappedMarketplace.mappedCategories;
    let products = await db.collection('product').find({sku:{ $in: selectedProductsSkus }, owner: ownerId}).toArrayAsync();
    let itemsMapped = parser.itemToMercadolivre(products,mappedMarketplace.mappedAttributes,mappedCategories,configuration);
    let meli = await mercadolivre.meli(mappedMarketplace.settings.accessToken, mappedMarketplace.settings.refreshToken);

    sendApi(itemsMapped, meli);
    res.json('ok');
  }else{
    res.status(400).send({message:'There is not platform registered'});
  }


  async function sendApi(items, meliObject){
    items.forEach(async item => {
      console.log(item);
      let result = await meliObject.postAsync(`/items/`,item);
      let params={
        resource:'product',
        id: item.seller_custom_field,
        message: result.message? result.message: result.permalink,
        info: result.cause,
        origin:'hobox',
        destiny: 'meli',
        status: result.id ? 'success':'fail',
        owner: ownerId
    };
    console.log(result);
      syncLog.log(params);
      logger.info({message: params.message, meta:{resource: params.resource, origin: params.origin, destiny: params.destiny, id: params.id, seller: sellerId, owner: params.owner, action: 'send product to meli' } });
    });
  }

};