process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
let magento = require('../../../service/magento');
const helper = require('../helper');
const syncLog = require('../../../service/syncLog');
const logger = require('../../../service/winston');



//get list of products
/* exports.getList =  function(req, res){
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
        marketplace['marketplaces'] =  { $eq: {} };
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
                  status: item.marketplaces && item.marketplaces.mercadolivre?'Conectado':'Desconectado',
                  marketplaces: getAllProperties(item.marketplaces)
                }
              }),
            total: count,
            pages: Math.ceil(count/limit)
          }
        );
    });
  });

} */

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
exports.syncProductIntegrator = async function(req, res){
  let db = req.db;
  const ownerId = req.decoded._id;
  let categories = [];

  try{
    let result = await db.collection('category').findOneAsync({ owner: ownerId }); //get categories
    if(result)
      categories = result.categories;
  } catch(err){  throw err; }

  let platform =  await db.collection('plataform').findOneAsync( { plataform: 'magento', owner: ownerId });
  !platform ? res.status(400).send({message:'There is not magento platform registered'}) : syncMagento(platform);

  function syncMagento(plataform){
    if(!plataform.syncConfig || !plataform.syncConfig.product.receive.value)
      return res.status(400).send({message:'Verifique as configurações de sincronização'});

    magento(plataform).xmlrpc.auto.integrator.product.items('default', null, null, function (error, result) {
      if(error)
        res.status(400).send({message: 'wrong credentials or magento server is not connected'});
      else{
        res.json('ok');
        result.map(function(product){
          let categoriesCurrent = product.attributes.filter(obj=> helper.getValue('categories',obj)).map(obj => { return obj.value.replace(/\s/g,'').split(";"); } )[0]
          let filtered = [];
          if(categoriesCurrent){
            filtered = categories.filter(f => categoriesCurrent.includes(f.id));
          }
          const priceCurrent = parseFloat(product.attributes.filter(obj => helper.getValue('price',obj)).map(obj => { return obj.value } )[0]);
          product = {
            owner: ownerId,
            id: product.attributes.filter(obj => helper.getValue('product_id',obj))[0].value,
            sku: product.attributes.filter(obj => helper.getValue('sku',obj))[0].value,
            status: product.attributes.filter(obj => helper.getValue('status',obj))[0].value,
            name: product.attributes.filter(obj => helper.getValue('name',obj))[0].value,
            description: product.attributes.filter(obj => helper.getValue('description',obj))[0].value,
            weight: parseFloat(product.attributes.filter(obj => helper.getValue('weight',obj)).map(obj => { return obj.value } )[0]),
            images: product.image_urls,
            categories: filtered,
            attributes: product.attributes.filter(obj => helper.getAttributes(obj)),
            option_attributes: product.multiselect_attributes,
            price: !isNaN(priceCurrent) ? priceCurrent : 0
          };
          saveProduct(product)
        });
      }
    });
  }

  function saveProduct(product){
      db.collection('product').update(
        { id: product.id, owner: ownerId },
        {
          $set: product
        },
        { upsert: true },
        function(err, result){
          if(err){
            //console.log(err);
            logger.error({message: err, meta:{resource:'product', origin:'magento', destiny:'hobox', owner: ownerId, action:'update product' } });
          }else{
            //console.log(result);
            if(result.result.nModified > 0 )
            setLastTimeUpdated(product);
            return;
          }
        }
      );
  }

  function setLastTimeUpdated(product){
    db.collection('product').update(
      { id: product.id, owner: ownerId },
      {
        $currentDate: {
          lastModified: true
        },
        $set: product
      },
      { upsert: false },
      function(err, result){
        err ?
          console.log(err)
        :
          logger.info({message: err, meta:{resource:'product', origin:'magento', destiny:'hobox', results: result, owner: ownerId, action:'update product' } });
        }
    );

  }


};
/* */

//synchonize stock magento
/* exports.syncStock = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  let productsIds=[];
  let platform = undefined;

  try{
    let products = await db.collection('product').find({ owner: ownerId }).toArrayAsync();
    productsIds = products.map(product =>{ return product.id; });
  } catch(err){
     res.status(400).send({message : 'there is not products for synchronization'});
     throw err;
  }

  platform = await db.collection('plataform').findOneAsync({ plataform: 'magento', owner: ownerId });

  !platform ?
     res.status(400).send({message: 'There is not platform registered '})
  :(
    magento(platform).xmlrpc.auto.catalog.product.stock.list(
      productsIds,
      function(error, result) {
        if(!error)
          result.map(product => {
            updateStock(product.product_id, product.qty, req);
          });
          return res.status(202).send('sync started');
      }
    )
  )


  function updateStock(productId, qty, req){
    const db = req.db;
    const ownerId = req.decoded._id;
    qty = parseInt(qty); //convert qty to integer

    db.collection('product').update(
        { id: productId, owner: ownerId },
        { $set : { qty: qty }},
        { upsert: false },
        function(err, result){
          if(err)
              fs.createWriteStream('./logs/magento.log', {flags: 'a'}).
              write(new Date() +' error on update stock of the product: '+  productId+ '\n');
          else
              return;
        }
    );
  }

} */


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
