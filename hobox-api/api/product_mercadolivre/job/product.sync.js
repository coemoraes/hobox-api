
const syncLog = require('../../../service/syncLog');
const Meli = require('../../../service/mercadolivre');

//syncronize products from mercado livre
module.exports = async function(db){
  let meliObject;
  let ownerId;
  try{
    let platforms = await db.collection('plataform').find({ plataform: 'mercadolivre' }).toArrayAsync();
     if(platforms.length > 0)
        platforms.forEach(result=> main(result));
  }catch(err){
      throw err;
  }

  async function main(platform){
      ownerId = platform.owner;
      meliObject = await Meli.meli(platform.settings.accessToken, platform.settings.refreshToken);
      let sellerId = platform.settings.seller;
      const pageSize = 100;
      let itemsTotal = 100;
      for(let i=0; i<itemsTotal; i=i+pageSize){
        let items = await meliObject.getAsync(`/users/${sellerId}/items/search`,{limit: pageSize, offset:i});
        itemsTotal = items.paging.total;
        items.results.map(async item => await getDetailsAboutItem(item));
      }
  }

  async function getDetailsAboutItem(item){
    let itemCurrent = await meliObject.getAsync(`/items/${item}`,{});
    saveItem(itemCurrent);
  }

  async function saveItem(item){
    try{
      await db.collection('product').updateAsync(
        { owner: ownerId, sku: item.seller_custom_field },
        { $set: {"marketplaces.mercadolivre": item}},
        { upsert: false }
      );
    }catch(err){
      console.log(err);
    }
  }

};