
const Meli = require('../../../service/mercadolivre');
const db = require('../../../service/db');

module.exports = async function(platform, cb){
  console.log('emtrpi');
  try{
    let meliObject = await Meli.meli(platform.settings.accessToken, platform.settings.refreshToken);
    let products = await getProductsForUpdate();
    console.log('products',products);
    sendApi(products,meliObject);
  }catch(err){
    cb(err.message,null);
  }

  async function getProductsForUpdate(){
    let listProduct =  await db.collection('product').find().toArrayAsync(
      { owner: platform.ownerId,
          $and: [
            { 'sync.mercadolivre': { $exists: true } },
            { lastModified:{ $gte: 'sync.mercadolivre' } }
          ]
      }
    );

    return listProduct;
  }

  async function sendApi(items, meliObject){
    items.forEach(async item => {
      console.log(item);
      let result = await meliObject.putAsync(`/items/${item.id}`,item);
      confirmUpdate(result);
    });
    cb(null,'success');

  }

  function confirmUpdate(result){
    console.log(result);

  }



}