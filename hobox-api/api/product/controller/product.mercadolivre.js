const helper = require('../../../helpers/index');
const meli = require('mercadolibre');
let Promise = require("bluebird");


  async function getMeli(req){
    const db = req.db;
    let mercadolivreCredentials = req.mercadolivreCredentials;
    const ownerId = req.decoded._id;
    let platform = await db.collection('plataform').findOneAsync({plataform: 'mercadolivre', owner: ownerId},  function(err, platform) {return platform;});
    let meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, platform.settings.accessToken,platform.settings.refreshToken);
    Promise.promisifyAll(meliObject);
    return {
      meliObject: meliObject,
      platform: platform
    }
}

//get list of product or get product by sku from Mercado livre
exports.getProductsML = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  let sku = req.query.sku? req.query.sku: null;

  try{
    if(sku){
      let product = null;
      product = await db.collection('product').findOneAsync(
        {
          "marketplaces.mercadolivre.seller_custom_field": sku,
          owner: ownerId
        }
      );
      let result = product ? product.marketplaces.mercadolivre : null;
      res.json(result);
     }else{
      let products = await db.collection('product').find({ owner: ownerId }).toArrayAsync();
      res.json(products.map(result=>result.marketplaces.mercadolivre));
     }
  }catch(err){
    res.status(400).send(err);
  }
};

//syncronize products from mercado livre
exports.syncProductFromML = async function(req, res){
  const db = req.db;
  let mercadolivreCredentials = req.mercadolivreCredentials;
  const ownerId = req.decoded._id;
  let meliObject = getMeli(req).meliObject;
  let plataform = getMeli(req).platform;

  let sellerId = plataform.settings.seller;
  const pageSize = 100;
  let itemsTotal = 100;
  for(let i=0; i<itemsTotal; i=i+pageSize){
    let items = await meliObject.getAsync(`/users/${sellerId}/items/search`,{limit: pageSize, offset:i});
    itemsTotal = items.paging.total;
    items.results.map(async item => await getDetailsAboutItem(item));
  }

  async function getDetailsAboutItem(item){
    let itemCurrent = await meliObject.getAsync(`/items/${item}`,{});
    saveItem(itemCurrent);
  }

  function saveItem(item){
    db.collection('product').update(
      { owner: ownerId, sku: item.seller_custom_field },
      { $set: {"marketplaces.mercadolivre": item}},
      { upsert: false },
      function(err, item) {
        if(err){
          fs.createWriteStream('./logs/mercadolivre.log', {flags: 'a'}).
          write(new Date() +' error on update product of mercadolivre.product: '+  item.id+ '\n');
        }
        else
          return;
      }
    );
  }

};

exports.sendProductsToMarketplace = async function(req, res){

  const db = req.db;
  const ownerId = req.decoded._id;
  let selectedProductsSkus = req.body.productList;
  const configuration = req.body.configuration;
  let mappedMarketplace = await db.collection('plataform').findOneAsync({plataform: 'mercadolivre', owner: ownerId});
  let mappedCategories = mappedMarketplace.mappedCategories;
  let products = await db.collection('product').find({sku:{ $in: selectedProductsSkus }, owner: ownerId}).toArrayAsync();
  const defaultFields = ['name','description','qty','sku','weight','price','status'];
  let itemsMapped = mappingProduct(products, mappedMarketplace.mappedAttributes);
  itemsMapped = convertToMercadolivreFormat(itemsMapped);
  itemsMapped = setConfiguration(itemsMapped,configuration);
  itemsMapped = clearItems(itemsMapped);
  let Meli = await getMeli(req);
  const meliObject = Meli.meliObject;

  sendApi(itemsMapped, meliObject);

  function clearItems(items){
    return itemsMapped.map(item=>{
      if( item['dimensions.height'] && item['dimensions.width'] && item['dimensions.length'] && item.weight)
        item.shipping.dimensions=`${item['dimensions.height']}x${item['dimensions.height']}x${item['dimensions.length']},${item.weight}`;
      delete item['dimensions.height'];
      delete item['dimensions.width'];
      delete item['dimensions.length'];
      delete item.weight;
      delete item.promotional_price;
      item['currency_id'] ='BRL';
      return item;
    });

  }

  async function sendApi(items, meliObject){
    items.forEach(async item => {
      console.log(item);
      let result = await meliObject.postAsync(`/items/`,item);
      res.json(result);
    });
  }


  function setConfiguration(items, configuration){
    let itemsMapped =  items.map(item=>{
      item.shipping = {
        mode:  configuration.shippingMode,
        free_shipping: configuration.shippingFree
      };
      item.listing_type_id = configuration.listingType;

      return item
    });
    return itemsMapped;
  }

  function convertToMercadolivreFormat(items){
    let mappedItems = items.map(arrayItem =>{
      let item =  arrayItem.reduce((obj, item) => {
        obj[item.name] = item.value;
        return obj;
      }, {});
      return item;
    });
    return mappedItems;
  };

  //return value of attribute
  function mappingAttributes(mappedAt, attributes){
    let value = attributes.reduce((acum, current)=>current.key==mappedAt.hoboxName? acum=current.value: acum,'');
    if(mappedAt.options){
     value = mapOptions(mappedAt.options,value);
    }
    return value;
  }

  function mapOptions(options, value){
    return options.reduce((option, current)=> current.hobox==value? option = current.ml: option,'');

  }

  //return item mapped for marketplace
  function mapItemforMarketplace(item, mappedMarkteplace){
    let categoryMapped = mapCategories(item);
    let picturesMapped = mapPictures(item);

    let itemMapped =  mappedMarkteplace.map((mappedAt) => {
      if(defaultFields.includes(mappedAt.hoboxName)){
        return {
          name:mappedAt.marketplaceName,
          value: mappedAt.options ? mapOptions(mappedAt.options,item[mappedAt.hoboxName]) : item[mappedAt.hoboxName]
        }
      }
      else
        return {
          name:mappedAt.marketplaceName,
          value: mappingAttributes(mappedAt, item.attributes)
        }
    });

    itemMapped.push(categoryMapped);//add category mapped
    itemMapped.push(picturesMapped);//add pictures mapped

    return itemMapped;
  }

  function mappingProduct(products, mappedAttributesMarketplace){
    let itemsMapped = products.map(item=>mapItemforMarketplace(item, mappedAttributesMarketplace));
    return (itemsMapped);
  }

  function mapPictures(item){
    let imagesArray = [];
    imagesArray = item.images.map(img=>{
      return {"source": img}
    });
    return {
      name: 'pictures',
      value: imagesArray
    }
  }

  function mapCategories(item){

    categoryDefault = 'MLB3530';

    let reducer  = function(cat,current){
      if(item.categories[0]==current.hobox)
        return cat=current.marketplace
      else
        return cat;
    };

    let categoryId = mappedCategories? mappedCategories.reduce(reducer, categoryDefault) : categoryDefault;

    return {
      name: 'category_id',
      value: categoryId
    };
  }

    //formato de produto do mercado livre
  /*  let formatedML = {
      currency_id:"MLB", ob usar id de moedda
      title:'', ob
      description: '', ob
      condition:'',
      category_id: '', ob
      available_quantity:'', ob
      pictures:'', ob
      price: double, ob
      custom_field_id: '', ob

      listing_type_id:'', ob
      warranty:'' verificar type and time
      payment type verificar
      shipping verificar

      attributos optativos depois
   }; */

};