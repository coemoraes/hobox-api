process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
let magento = require('../../lib/magento.js');
const helper = require('../../helpers/index');
const meli = require('mercadolibre');
let Promise = require("bluebird");


//get list of products
exports.getList =  function(req, res){
  let db = req.db;
  let ownerId = req.decoded._id;
  const limit = req.query.limit ? req.query.limit : 100;
  const page = req.query.page ? parseInt(req.query.page) * limit - limit : 0;
  const sort = req.query.sort ? req.query.sort : 'id';
  const direction = req.query.direction ? parseInt(req.query.direction) : 1;
  let marketplaces =  req.query.marketplaces;
  let categories = req.query.categories;
  let filter = [];

  if(categories){
    let filterOr =[];

    categories.map(m=>{
      category = {
        id: m
      }
      filterOr.push(category);
    })
    console.log('cat',filterOr);

    filter.push({
      categories: {
        "$elemMatch": { $or: filterOr }
      }
    });
  }

  if(marketplaces){
    let filterOr =[];

    marketplaces.map(m=>{
      marketplace = {};
      if(m=='none')
        marketplace['marketplaces'] =  { $eq: undefined };
      else
        marketplace['marketplaces.'+m] =  { $exists: true };

      filterOr.push(marketplace);
    })
    console.log('aa',filterOr);

    filter.push({ $or: filterOr })
  }

  req.query.priceTo ? filter.push({ price: { $lte: parseFloat(req.query.priceTo) }}) : null;
  req.query.priceFrom ? filter.push({ price: { $gte: parseFloat(req.query.priceFrom) }}) : null;
  req.query.qtyTo ? filter.push({ qty: { $lte: parseInt(req.query.qtyTo) }}) : null;
  req.query.qtyFrom ? filter.push({ qty: { $gte: parseInt(req.query.qtyFrom) }}) : null;
  req.query.sku ? filter.push({ sku: req.query.sku }) : null;
  req.query.name ? filter.push({ name: {$regex: `.*${req.query.name}.*`, $options: 'i'}}) : null;

  if(filter.length < 1)
    filter.push({})

  function getAllProperties(obj) {
    let properties = [];
    for (property in obj) {
      properties.push(property);
    }
    return(properties);
  }

  let currentSort={};
  currentSort[sort] = direction;

  db.collection('product').find({ owner: ownerId,  $and: filter }).count(function(err, count){
    db.collection('product').find({owner: ownerId, $and: filter}).sort(currentSort).limit(limit).skip(page).toArray(function(err, items) {
      if(err)
        return res.json(err);
      else
        return res.json(
          {
            products: items.map(item =>
              {
                return {
                  id: item.id,
                  sku: item.sku,
                  status: item.status,
                  name: item.name,
                  description: item.description,
                  image: item.images[0],
                  categories: item.categories,
                  price: item.price,
                  qty: item.qty,
                  status: item.marketplaces?'Conectado':'Desconectado',
                  marketplaces: getAllProperties(item.marketplaces)
                }
              }),
            total: count,
            pages: Math.ceil(count/limit)
          }
        );
    });
  });

}

//get product by SKU
exports.getProduct =  function(req, res){
  let db = req.db;
  let ownerId = req.decoded._id;
  let skuParam = req.params.sku;
  db.collection('product').findOne({ owner: ownerId, sku: skuParam }, function(err, product){
    if(err)
      return res.json(err);
    else
      return res.json(product);
  });

}

//synchonize product magento
exports.syncProductIntegrator = function(req, res){
  let db = req.db;
  const ownerId = req.decoded._id;
  let categories = [];

  //get categories
  db.collection('category').findOne({ owner: ownerId }, function(err, items) {
    if(err){
      return {
        message: err
      };
    }
    else{
       return categories = items.categories;
    }
  });

  //get plataform config
  db.collection('plataform').findOne(
    { plataform: 'magento', owner: ownerId },
    function(err, plataform) {
        if (err) {
            res.status(400).send(err);
        }else {
          res.status(202).send('products has been saved');
          //call magento - receive list of products from magento
          magento(helper.magento.getConfig(plataform)).xmlrpc.auto.integrator.product.items('default', null, null, function (error, result) {
            if(error)
              res.json(error);
            else{
              result.map(function(product){
                let categoriesCurrent = product.attributes.filter(obj=> helper.products.getValue('categories',obj)).map(obj => { return obj.value.replace(/\s/g,'').split(";"); } )[0]
                let filtered = [];
                if(categoriesCurrent){
                  filtered = categories.filter(f => categoriesCurrent.includes(f.id));
                }

                const priceCurrent = parseFloat(product.attributes.filter(obj => helper.products.getValue('price',obj)).map(obj => { return obj.value } )[0]);

                product = {
                  owner: ownerId,
                  id: product.attributes.filter(obj => helper.products.getValue('product_id',obj))[0].value,
                  sku: product.attributes.filter(obj => helper.products.getValue('sku',obj))[0].value,
                  status: product.attributes.filter(obj => helper.products.getValue('status',obj))[0].value,
                  name: product.attributes.filter(obj => helper.products.getValue('name',obj))[0].value,
                  description: product.attributes.filter(obj => helper.products.getValue('description',obj))[0].value,
                  weight: parseFloat(product.attributes.filter(obj => helper.products.getValue('weight',obj)).map(obj => { return obj.value } )[0]),
                  images: product.image_urls,
                  categories: filtered,
                  attributes: product.attributes.filter(obj => helper.products.getAttributes(obj)),
                  option_attributes: product.multiselect_attributes,
                  price: !isNaN(priceCurrent) ? priceCurrent : 0
                };

                //save product
                db.collection('product').update(
                  { id: product.id, owner: ownerId },
                  { $set: product },
                  { upsert: true },
                  function(err, result){
                    if(err)
                        fs.createWriteStream('./logs/magento.log', {flags: 'a'}).
                        write(new Date() +' error on update/insert product from magento: '+  product.id+ '\n');
                    else
                        return;
                  }
                );
              });
            }
          });
        }
    }
  );
};

//synchonize stock magento
exports.syncStock = function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  let productsIds=[];

  db.collection('product').find({ owner: ownerId }).toArray(
    function(err, products){
      if(!err){
        productsIds = products.map(product =>
          {
            return product.id;
          }
        );
        db.collection('plataform').findOne(
          { plataform: 'magento', owner: ownerId },
          function(err, plataform) {
            if (err) {
                res.status(400).send(err);
            }else {
              magento(helper.magento.getConfig(plataform)).xmlrpc.auto.catalog.product.stock.list(
                productsIds,
                function(error, result) {
                  if(!error)
                    result.map(product => {
                      updateStock(product.product_id, product.qty, req);
                    });
                    return res.status(202).send('sync started');
                }
              );
            }
          }
        );
      }
    }
  );

}

function updateStock(productId, qty, req){
  const db = req.db;
  const ownerId = req.decoded._id;
  qty = parseInt(qty); //convert qty to integer

  db.collection('product').update(
      { id: productId, owner: ownerId },
      {$set : { qty: qty }},
      {upsert:false},
      function(err, result){
        if(err)
            fs.createWriteStream('./logs/magento.log', {flags: 'a'}).
            write(new Date() +' error on update stock of the product: '+  productId+ '\n');
        else
            return;
      }
  );

}

exports.info = function(req, res){
  //var filter = magento.xmlrpc.auto.set_filter.sku("406");
  //console.log(filter);
  magento.xmlrpc.auto.catalog.product.stock.list(750, function(error, result) {
    if(error)
      return res.json(error);
    else
      return res.json(result);
  });

};

//get list of product or product by sku from Mercado livre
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
      let result = product? product.marketplaces.mercadolivre : null;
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
  let plataform = await db.collection('plataform').findOneAsync({plataform: 'mercadolivre', owner: ownerId},  function(err, plataform) {return plataform;});
  let meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, plataform.settings.accessToken,plataform.settings.refreshToken);
  Promise.promisifyAll(meliObject);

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

  res.json(itemsMapped);

  function setConfiguration(items, configuration){
    let itemsMapped =  items.map(item=>{
      item.listing_type_id = configuration.listingType;
      item.shipping_mode = configuration.shippingType;
      item.free_shipping = configuration.shippingFree;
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
  function mappingAttributes(mappedAt,attributes){
    let value = attributes.reduce((acum, current)=>current.key==mappedAt.hoboxName? acum=current.value: acum);
    if(mappedAt.options){
      value = mappedAt.options.reduce((option='', current)=> current.hobox==value? option = current.ml: option);
    }
    return value;
  }

  //return item mapped for marketplace
  function mapItemforMarketplace(item, mappedMarkteplace){
    let categoryMapped = mapCategories(item);
    let picturesMapped = mapPictures(item);

    let itemMapped =  mappedMarkteplace.map((mappedAt) => {
      if(defaultFields.includes(mappedAt.hoboxName))
        return {
          name:mappedAt.marketplaceName,
          value: item[mappedAt.hoboxName]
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

    let categoryId = mappedCategories.reduce(reducer, categoryDefault);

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