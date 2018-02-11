process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
let magento = require('../lib/magento.js');
const helper = require('../helpers/index');


//get list of products
exports.getList =  function(req, res){
  let db = req.db;
  let ownerId = req.decoded._id;
  const limit = req.query.limit ? req.query.limit : 100;
  const page = req.query.page ? parseInt(req.query.page) * limit - limit : 0;
  let filter = [];
  req.query.sku ? filter.push({ sku: req.query.sku }) : null;
  req.query.name ? filter.push({ name: {$regex : /tubo/} }) : null;
  if(filter.length < 1)
    filter.push({})

  db.collection('product').find({ owner: ownerId,  $or: filter }).count(function(err, count){
    db.collection('product').find({owner: ownerId, $or: filter}).sort({'id': 1}).limit(limit).skip(page).toArray(function(err, items) {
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
                  qty: item.qty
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