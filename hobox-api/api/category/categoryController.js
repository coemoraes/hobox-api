
let magento = require('../../lib/magento.js');
const meli = require('mercadolibre');
const helper = require('../../helpers/index');

function organizeCategory(result,parent){
  if(result.length>0){
     result.map(function(item){
      if(item.children.length > 0){
        organizeCategory(item.children, item.name);
      }
      categories.push({
        id: item.category_id,
        name:parent+'>'+item.name
      });
    });
  }
}


exports.updateCategory =  function(req, res){
  let db = req.db;
  const ownerId = req.decoded._id;
  let id = req.params.id;
  let name = req.body.name;

  db.collection('category').findOneAndUpdate(
    { owner: ownerId, "categories.id": id },
    { $set: { "categories.$.name": name } },
    { returnOriginal: false },
     function(err, result) {
      if(err){
        return res.status(400).send({
          message: err
        });
      }else{
        return res.json(result.value);
      }
    }
  );
};


exports.removeCategory =  function(req, res){
  let db = req.db;
  const ownerId = req.decoded._id;
  let id = req.params.id;

  db.collection('category').update(
    { owner: ownerId },
    { $pull: { categories: { id: id } } },
    { multi: false},
     function(err, result) {
      if(err){
        return res.status(400).send({
          message: err
        });
      }else{
        return res.json('ok');
      }
    }
  );
};

exports.syncCategories = function(req, res){
  let db = req.db;
  categories = [];
  var result = [];
  const ownerId = req.decoded._id;

  db.collection('plataform').findOne(
    { plataform: 'magento', owner: ownerId },
    function(err, plataform) {
        if (err) {
            res.status(400).send(err);
        }else {
          magento(helper.magento.getConfig(plataform)).xmlrpc.auto.catalog.category.tree(1,"default", function (error, item) {
            if(error){
                console.log('entrou erro');
                return res.status(400).send({
                  message: 'dados da plataforma estão incorretos'
                });
              }
              else{
                console.log(item);
                organizeCategory(item.children,item.name);
                db.collection('category').update(
                  { owner: ownerId },
                  { owner: ownerId, categories: categories },
                  { upsert: true },
                  function(err, items) {
                    if(err){
                      return res.status(400).send({
                        message: err
                      });
                    }else
                      res.json(
                        {
                          message: 'dados salvos com sucesso',
                          categories: categories
                        }
                      );
                  }
                );
              }
          })
        }
    }
  )
};

exports.getCategories =  function(req, res){
  let db = req.db;
  var result = [];
  const ownerId = req.decoded._id;

  db.collection('category').findOne({ owner: ownerId }, function(err, items) {
    if(err){
      return res.status(400).send({
        message: err
      });
    }
    else{
       return res.json(items.categories);
    }
  });
};


exports.getCategoriesML = async function(req, res){
  let db = req.db;
  let categories = [];
  var result = [];
  const ownerId = req.decoded._id;
  const mercadolivreCredentials = req.mercadolivreCredentials;
  const id = JSON.parse(req.params.id);
  const categoryId = req.params.categoryId;
  console.log('en',id);

  let platform = await db.collection('plataform').findOneAsync({_id:id, owner: ownerId },
    function(err, platform) {
        if (err)
            return err;
        else
          return platform;
    }
  );
  console.log('plat',platform);
  let meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, platform.settings.accessToken,platform.settings.refreshToken);

  if(!!categoryId && categoryId!= 0)
    meliObject.get(`/categories/${categoryId}`,
      function(err, result){
          if(err)
              console.log(err);
          else{
            return res.json(result);
          }
      }
    );
  else
    meliObject.get('/sites/MLB/categories',
      function(err, result){
            if(err)
                console.log(err);
            else{
              res.json(result);
            }
        }
    );


  function getCategoriesChildren(category){
    const id = category.id;
    meliObject.get(`/categories/${id}`,
      function(err, result){
          if(err)
              console.log(err);
          else{
              //console.log(result);
              if(result.children_categories.length > 0){
                result.children_categories.map(ch=>getCategoriesChildren(ch));
                return category.children = result.children_categories;
              }
          }
      }
    );
  }
};