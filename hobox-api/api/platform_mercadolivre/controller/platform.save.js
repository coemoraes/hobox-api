const data = require('../data');

module.exports = function(req, res){
  let db = req.db;
  const ownerId = req.decoded._id;
  const idClient  = JSON.parse(req.body.plataform._id);
  const emailMl  = req.body.plataform.settings.email;
  let mappingOrderStatus = data.mercadolivreStatus;
  let mappedAttributesDefault = data.mappedAttributesDefault;
  db.collection('plataform').findOne({_id: idClient},
      function(err, plataform){
      if(err)
          return res.send(err);
      else{
          plataform.owner = ownerId;
          plataform.mappedOrderStatus = mappingOrderStatus;
          plataform.mappedAttributes = mappedAttributesDefault;
          if(plataform.settings.email != emailMl)
              res.send('error');
          db.collection('plataform').update(
              { _id: idClient },
              plataform,
              function(err, result){
              if(result){
                  module.exports.getCategories(req, plataform);
                  res.send('updated');
              }
          })
      }
  });
};
