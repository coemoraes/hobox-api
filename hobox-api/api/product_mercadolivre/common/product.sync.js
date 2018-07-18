const syncLog = require('../../../service/syncLog');
const Meli = require('../../../service/mercadolivre');
const db = require('../../../service/db');
const logger = require('../../../service/winston');

module.exports = async function(platform, cb){
  const ownerId = platform.owner;
  let meliObject;
  const sellerId = platform.settings.seller;
  const pageSize = 100;
  let itemsTotal = 100;
  let skusMeli = [];
  let connect = await connectMeli();
  let products = [];
  let itemsForUpdate = [];


  if(connect.error)
    return cb(connect.error,null);

  for(let i=0; i<itemsTotal; i=i+pageSize){
    let items = await getItemsFromMercadolivre(i);
    if(items.error)
      break;
    itemsTotal = items.paging.total;
    const result = await Promise.all(items.results.map(async (itemId, index) => await getItemDetailsAndSave(itemId)));
    console.log(result);
  }
  console.log('fora do for');
  manageResult();


  async function manageResult(){
    analyseAnnouncesBySku();
    const resultHandle = await handleItems();
    console.log(resultHandle);
    clear();
    return cb(null,'success');
  }

  async function handleItems(){
    await Promise.all(products.map( async (product) =>
      itemsForUpdate.includes(product)?
        saveItem(product) //shold update hobox
      :
       pauseAnnounce(product.id) //shold pause announce
    ));
  }

  async function pauseAnnounce(itemId){
    let resultUpdateItem = await meliObject.putAsync(`/items/${itemId}`,{'status': 'paused'});
    console.log(resultUpdateItem);


  }


  async function getItemsFromMercadolivre(i){
      let items = await meliObject.getAsync(`/users/${sellerId}/items/search`,{limit: pageSize, offset:i});
      return items;
  }


  async function connectMeli(){
    try{
      return meliObject = await Meli.meli(platform.settings.accessToken, platform.settings.refreshToken);
    }catch(err){
      logger.error({message: err, meta:{resource:'product', origin:'mercadolivre', destiny:'hobox',seller :sellerId, owner: ownerId, action:'meli.get.products' } });
      return ({error: err});
    }
  }

  async function getItemDetailsAndSave(itemId){
    try{
      let itemCurrent = await meliObject.getAsync(`/items/${itemId}`,{});
      //console.log('itemCurrent',itemCurrent);
      products.push(itemCurrent);
      //saveItem(itemCurrent);
      return 'ok';
    }catch(err){
      logger.error({message: err, meta:{resource:'product', origin:'mercadolivre', destiny:'hobox',seller: sellerId, owner: ownerId, action:'meli.get.product' } });
      console.log('getItemDetailsAndSave',err);
      return 'fail';
    }
  }

  async function analyseAnnouncesBySku(){
    let skus =  products.map(p => p.seller_custom_field).filter(onlyUnique);
    skusMeli = skus;
    skus.forEach((sku)=>{
      let listItems = listItemsBySku(sku);
      let selectedItem = selectItemForUpdate(listItems);
      itemsForUpdate.push(selectedItem);

      console.log(sku, selectedItem.id);

    });

    function listItemsBySku(sku){
      return products.filter(product => product.seller_custom_field == sku);

    }

    function selectItemForUpdate(listItems){
      return listItems.reduce( function(acum, elem){
        if(acum == null || elem.sold_quantity > acum.sold_quantity){
          let i = 0;
          console.log('count',i++);
          acum = elem;
        }else if(acum.sold_quantity == elem.sold_quantity && (acum.status=='paused' || acum.status=='closed') && elem.status=='active'){
          let i = 0;
          console.log('count2',i++);
          acum = elem;
        }

        return acum;
      },null);

    }

  }


  function onlyUnique(value, index, self) {
    return self.indexOf(value) === index;
  }

  async function saveItem(item){
    try{
      //skusMeli.push(item.seller_custom_field);
      let result = await db.collection('product').updateAsync(
        { owner: ownerId, sku: item.seller_custom_field },
        { $set: {"marketplaces.mercadolivre": item} },
        { upsert: false }
      );
    }catch(err){
      logger.error({message: err, meta:{resource:'product', origin:'mercadolivre', destiny:'hobox', seller: sellerId, owner: ownerId, action:'save product' } });
    }
  }

  async function clear(){
    console.log('entrou no clear');
    try {
     let result =  await db.collection('product').updateManyAsync(
        { owner: ownerId, sku:  { $nin: skusMeli } },
        { $unset: {"marketplaces.mercadolivre": null} }
      );
    }catch (err) {
      logger.error({message: err, meta:{resource:'product', origin:'mercadolivre', destiny:'hobox', seller: sellerId, owner: ownerId, action:'clear product' } });
    }

  }

}