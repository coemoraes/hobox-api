const magento = require('../../../service/magento');

module.exports = function(req, res){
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
          magento(plataform).xmlrpc.auto.catalog.category.tree(1,"default", function (error, item) {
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