var _config = require("../config.json");
process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
var magento = require('../lib/magento.js')(_config);
const helper = require('../helpers/index');
let categoria = [];

//get list of products
exports.getList =  function(req, res){
  let db = req.db;
  let userId = req.decoded._id;

  db.collection('product').find({owner: userId}).toArray( function(err, items) {
    if(err)
      return res.json(err);
    else
      return res.json(items.map(item =>
        {
          return {
            id: item.id,
            sku: item.sku,
            status: item.status,
            name: item.name,
            description: item.description,
            images: item.images[0],
            price: item.attributes.filter(obj => helper.products.getValue('price',obj)).map(obj => { return obj.value } )[0]
          }
        }
      ));
  });

}

//get product by SKU
exports.getProduct =  function(req, res){
  let db = req.db;
  let ownerId = req.decoded._id;
  let skuParam = req.params.sku;
  console.log(skuParam);
  db.collection('product').findOne({ owner: ownerId, sku: skuParam }, function(err, product){
    if(err)
      return res.json(err);
    else
      return res.json(product);
  });

}

exports.syncIntegrator = function(req, res){
  //var filter = magento.xmlrpc.auto.set_filter.sku("406");
  let db = req.db;
  //getCategorie(req);
  const ownerId = req.decoded._id;
  //db.collection('product').drop();
  //magento.xmlrpc.auto.integrator.product.itemsPaged('default', 1, 2, null, null, null, function (error, result) {
    magento.xmlrpc.auto.integrator.product.items('default', null, null, function (error, result) {
      if(error)
        res.json(error);
      else{
        res.status(202).send('products has been saved');
        //res.status(202).json(result);
        result.map(function(product){
          //console.log(product.attributes.map(getValue('categories',obj)));
         console.log(product.attributes.filter(obj => helper.products.getValue('categories',obj))[0]);
         let categories = [];
         //let categoriesCurrent = product.attributes.filter(obj=>getValue('categories',obj))[0].value.replace(/\s/g,'').split(";");

        // console.log(categoriesCurrent);
       /*categoriesCurrent.map(function(category){
              categoria.map(function(categ){
                  if(categ.category_id == category){
                    categories.push(categ.name);
                    return categ.name;
                  }
              });
            });
            */

            product = {
              id: product.attributes.filter(obj => helper.products.getValue('product_id',obj))[0].value,
              owner: ownerId,
              name : product.attributes.filter(obj => helper.products.getValue('name',obj))[0].value,
              description: product.attributes.filter(obj => helper.products.getValue('description',obj))[0].value,
              sku : product.attributes.filter(obj => helper.products.getValue('sku',obj))[0].value,
              status: product.attributes.filter(obj => helper.products.getValue('status',obj))[0].value,
              price: parseFloat(product.attributes.filter(obj => helper.products.getValue('price',obj)).map(obj => { return obj.value } )[0]),
              //categories: categories,
              images: product.image_urls,
              attributes: product.attributes.filter(obj => helper.products.getAttributes(obj)),
              option_attributes: product.multiselect_attributes
            };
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
        magento.xmlrpc.auto.catalog.product.stock.list(productsIds,
          function(error, result) {
            if(!error)
              result.map(product => {
                updateStock(product.product_id, product.qty, req);
              });
              return res.json('sync started');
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