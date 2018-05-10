var _config = require("../config.json");
process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
var magento = require('../lib/magento.js')(_config);
let categoria = [];

function getValue(attribute, obj){
  if(attribute==obj.key)
    return obj.value;

}

exports.sync = function(req, res){
   var db = req.db;
   let userId = req.decoded._id;
   getCategorie(req);
   magento.xmlrpc.auto.integrator.product.items('default',  null, null, function(error, result) {
    if(error)
      return res.json(error);
    else{
      db.collection('magento_product').save({products : result, _id: userId});
      let products = [];
      db.collection('magento_product').findOne({_id : userId}, function(error, items){
        if(error)
          res.json(error);
        else{
          console.log(items);
          items.products.map(function(product){
            let categories = [];
            let categoriesCurrent = product.attributes.filter(obj=>getValue('categories',obj));
            if(categoriesCurrent.length > 0){
              categoriesCurrent = categoriesCurrent[0].value.replace(/\s/g,'').split(";");
              categoriesCurrent.map(function(category){
                categoria.map(function(categ){
                    if(categ.category_id == category){
                      categories.push(categ.name);
                      return categ.name;
                    }
                });
              });
            }

            products.push({
              _id : product.attributes.filter(obj=>getValue('product_id',obj))[0].value,
              name : product.attributes.filter(obj=>getValue('name',obj))[0].value,
              categories: categories,
              sku : product.attributes.filter(obj=>getValue('sku',obj))[0].value,
              price: product.attributes.filter(obj=>getValue('price',obj))[0] ? product.attributes.filter(obj=>getValue('price',obj))[0].value : '',
              qty : product.attributes.filter(obj=>getValue('qty_ml',obj))[0] ? product.attributes.filter(obj=>getValue('qty_ml',obj))[0].value : '',
              image : product.image_urls[0]
            });
          })
          db.collection('product').save({items : products, _id: userId});
          return res.json('ok');
        }
      });
    }
  });
};

exports.getMagentoProducts = function(req, res){
  let db =  req.db;
  let userId = req.decoded._id;

  db.collection('magento_product').find({_id: userId}).toArray(function(err, items){
    if(err)
      res.json(err);
    else
      res.json(items);
  });
}

function organizeCategory(result,parent){
  if(result.length>0){
     result.map(function(item){
      if(item.children.length > 0){
        organizeCategory(item.children, item.name);
      }
      categoria.push({
        name:parent+' -> '+item.name,
        category_id: item.category_id
      });
    });
  }
}

function getCategorie(req){
  let db = req.db;
  var result = [];
  categoria = [];
  db.collection('category').find().toArray(function(err, items) {
    if(err){
      return ({
        message: err
      });
    }
    else{
       result = items.map(function(item){
         return organizeCategory(item.children,item.name);
       });
       return categoria;
    }
  });
}

exports.categories = function(req, res){
  let db = req.db;
  db.collection('category').drop();
  magento.xmlrpc.auto.catalog.category.tree(1,"default", function (error, result) {
    if(error){
      return res.status(400).send({
        message: error
      });
    }
    else{
      result.children

      db.collection('category').insert(result, function(err, items) {
        if(err){
          return res.status(400).send({
            message: err
          });
        }
      });
    }
    res.json({status:'ok'});
  });
};

exports.getCategories =  function(req, res){
  let db = req.db;
  var result = [];
  categoria = [];
  db.collection('category').find().toArray(function(err, items) {
    if(err){
      return res.status(400).send({
        message: err
      });
    }
    else{
       result = items.map(function(item){
         return organizeCategory(item.children,item.name);
       });
       return res.json(categoria);
    }
  });
};

exports.getDetails =  function(req, res){
  let db = req.db;
  let userId = req.decoded._id;
  let productId = req.params.id;
  let currentProduct = 'this product does not exist';
  db.collection('magento_product').findOne({_id:userId, }, function(err, items) {
    if(err)
      return res.json(err);
    else{
      items.products.map(function(product){
        if(product.attributes.filter(obj=>getValue('product_id',obj))[0].value == productId)
          return currentProduct = product.attributes;
      });
      return res.json(currentProduct);
    }
  });
}


exports.getList =  function(req, res){
  let db = req.db;
  let userId = req.decoded._id;

  db.collection('product').find({owner: userId}).toArray( function(err, items) {
    if(err)
      return res.json(err);
    else
      return res.json(items);
  });

}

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





/* exports.info = function(req, res){
    //var filter = magento.xmlrpc.auto.set_filter.sku("406");
    //console.log(filter);
    magento.xmlrpc.auto.integrator.product.list('default', null, null, function(error, result) {
      if(error)
        return res.json(error);
      else
        return res.json(result);
        //console.log(result);

 });

}; */

function info(product_id){
  magento.xmlrpc.auto.catalog.product.info(product_id,"default", function (error, result) {
    return result;
  });

}


//var db = req.db;
  /*   db.collection('user').findOne({ email: req.body.user.email},function(err, user) {
        if (err) throw err;
        if (!user || !bcrypt.compareSync(req.body.user.password, user.password)) {
            return res.status(401).json({ message: 'Authentication failed. Invalid user or password.' });
        }
        return res.json({ token: jwt.sign({ email: user.email, fullName: user.fullName, _id: user._id }, 'RESTFULAPIs') });
    }); */

// console.log(magento);

// magento.xmlrpc.manual.init(function(err) {
//   console.log(err);
//   console.log(magento);
// });

// magento.xmlrpc.auto.catalog.product.info("021-198-009/B", "shop_de", function (error, result) {
//   console.log(result);
// });

/* var filter = magento.xmlrpc.auto.set_filter.sku("406");

console.log(filter);
magento.xmlrpc.auto.catalog.product.list(filter, "default", function (error, result) {
  console.log(error);
  console.log(result);
});
 */



exports.syncIntegrator = function(req, res){
  //var filter = magento.xmlrpc.auto.set_filter.sku("406");
  //console.log(filter);
  let db = req.db;
  getCategorie(req);
  const ownerId = req.decoded._id;
  //db.collection('product').drop();
  console.log('entrou aqui');
  //db.collection('product').drop();
  //magento.xmlrpc.auto.integrator.product.itemsPaged('default', 1, 2, null, null, null, function (error, result) {
    magento.xmlrpc.auto.integrator.product.items('default', null, null, function (error, result) {
      if(error)
        res.json(error);
      else{
        res.status(202).send('products saved');
        //res.status(202).json(result);
        result.map(function(product){
          //console.log(product.attributes.map(getValue('categories',obj)));
         console.log(product.attributes.filter(obj=>getValue('categories',obj))[0]);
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
              _id: product.attributes.filter(obj=>getValue('product_id',obj))[0].value,
              owner: ownerId,
              name : product.attributes.filter(obj=>getValue('name',obj))[0].value,
              description: product.attributes.filter(obj=>getValue('description',obj))[0].value,
              sku : product.attributes.filter(obj=>getValue('sku',obj))[0].value,
              //price: product.attributes.filter(obj=>getValue('price',obj))[0].value,
              //specialPrice: product.attributes.filter(obj=>getValue('special_price',obj))[0].value,
              //qty : product.attributes.filter(obj=>getValue('qty_ml',obj))[0].value,
              status: product.attributes.filter(obj=>getValue('status',obj))[0].value,
              //weight: product.attributes.filter(obj=>getValue('weight',obj))[0].value,
              //height: product.attributes.filter(obj=>getValue('volume_altura',obj))[0].value,
              //width: product.attributes.filter(obj=>getValue('volume_largura',obj))[0].value,
              //length: product.attributes.filter(obj=>getValue('volume_comprimento',obj))[0].value,
              //categories: categories,
              images: product.image_urls,
              attributes: product.attributes,
              option_attributes: product.multiselect_attributes
            };
            db.collection('product').save(product, function(err, product) {
              if (err) {
                return res.status(400).send({
                    message: err
                });
              }
            });
        });
     }
  });
};

exports.customapi = function(req, res){
  magento.xmlrpc.auto.customapi.productOperationList(function (error, result) {
    if(error)
      res.json(error);
    else
      res.json(result);
  });
};

exports.info = function(req, res){
    //var filter = magento.xmlrpc.auto.set_filter.sku("406");
    //console.log(filter);
    let db = req.db;
    getCategorie(req);
    db.collection('product').drop();
    magento.xmlrpc.auto.catalog.product.list(null, "default", function (error, result) {
        if(error)
          res.json(error);
        else{
          result.map(function(product){
           let categories = [];
              product.category_ids.map(function(category){
                categoria.map(function(categ){
                    if(categ.category_id == category){
                      categories.push(categ.name);
                      return categ.name;
                    }
                });
              });
              product = {
                _id : product.product_id,
                name : product.name,
                categories: categories,
                sku : product.sku,
                price: '1,00',
                qty : '1'
              };
              db.collection('product').save(product, function(err, product) {
                if (err) {
                  return res.status(400).send({
                      message: err
                  });
                }
              });
          });
          res.json({status:'ok'});
       }
    });
};