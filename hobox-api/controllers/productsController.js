var _config = require("../config.json");



/* var config = {
  host: _config.host,
  port: _config.port || 80,
  "xmlrpc_path": _config.xmlrpc_path || "/index.php/api/xmlrpc/",
  "login": _config.login,
  "pass": _config.pass
} */




process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
var magento = require('../lib/magento.js')(_config);
let categoria = [];

exports.customapi = function(req, res){
  magento.xmlrpc.auto.customapi.productOperationList(function (error, result) {
    if(error)
      res.json(error);
    else
      res.json(result);
  });
};

exports.sync = function(req, res){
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

function getValue(attribute, obj){
 /*  if(attribute=='categories'){
    return {attribute : obj.value.toString().replace(/\s/g,'').split(";")};
  } */
  if(attribute==obj.key)
    return obj.value;
  
} 

exports.syncIntegrator = function(req, res){
  //var filter = magento.xmlrpc.auto.set_filter.sku("406");    
  //console.log(filter);
  let db = req.db;
  getCategorie(req);
  db.collection('product').drop();
  //db.collection('product').drop();
  magento.xmlrpc.auto.integrator.product.itemsPaged('default', 1, 70, null, null, null, function (error, result) {
    //magento.xmlrpc.auto.integrator.product.items('default', null, null, function (error, result) {
      if(error)
        res.json(error);
      else{
        result.map(function(product){
          //console.log(product.attributes.map(getValue('categories',obj)));
         let categories = [];     
         let categoriesCurrent = product.attributes.filter(obj=>getValue('categories',obj))[0].value.replace(/\s/g,'').split(";");
          
        // console.log(categoriesCurrent);
       categoriesCurrent.map(function(category){
              categoria.map(function(categ){
                  if(categ.category_id == category){
                    categories.push(categ.name);                        
                    return categ.name;
                  }
              });
            }); 
            product = {
              _id : product.attributes.filter(obj=>getValue('product_id',obj))[0].value,
              name : product.attributes.filter(obj=>getValue('name',obj))[0].value,
              categories: categories,
              sku : product.attributes.filter(obj=>getValue('sku',obj))[0].value,
              price: product.attributes.filter(obj=>getValue('price',obj))[0].value,
              qty : product.attributes.filter(obj=>getValue('qty_ml',obj))[0].value,
              image : product.image_urls[0]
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

 exports.info = function(req, res){
  //var filter = magento.xmlrpc.auto.set_filter.sku("406");    
  //console.log(filter);
  magento.xmlrpc.auto.integrator.product.itemsPaged('default', null, null, null, null, null, function(error, result) {
    if(error)
      return res.json(error);
    else
      return res.json(result);
  });
};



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
       //return res.json(items);
       result = items.map(function(item){         
         return organizeCategory(item.children,item.name);
       });
       //console.log(categoria.length);
       return categoria;
           
    }     
  });  
}

exports.getCategories =  function(req, res){
  let db = req.db;
  console.log(  'entrou aqui');
  var result = [];
  categoria = [];
  db.collection('category').find().toArray(function(err, items) { 
    if(err){
      return res.status(400).send({
        message: err
      });
    }
    else{
       //return res.json(items);
       result = items.map(function(item){         
         return organizeCategory(item.children,item.name);
       });
       console.log(categoria.length);
       return res.json(categoria);    
    }     
  });  
};


exports.getProducts =  function(req, res){
  let db = req.db;
  let i = 0;
  var novo=[];
  db.collection('product').find().toArray(function(err, items) {
    //db.close();
    if(err)
      return res.json(err);
    else   
      return res.json(items);
     /*  novo  = items.map(function(item){        
      magento.xmlrpc.auto.catalog.product.info(751,"default", function (error, result) {
         novo.push(result);
      });
    });   */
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