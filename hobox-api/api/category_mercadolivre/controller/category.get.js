const mercadolivre = require('../../../service/mercadolivre');

module.exports = async function(req, res){
  const db = req.db;
  let categories = [];
  var result = [];
  const ownerId = req.decoded._id;
  const categoryId = req.params.id;
  let meliObject = await mercadolivre.meli();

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
              if(result.children_categories.length > 0){
                result.children_categories.map(ch=>getCategoriesChildren(ch));
                return category.children = result.children_categories;
              }
          }
      }
    );
  }
};
