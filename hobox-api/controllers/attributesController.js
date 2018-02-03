var _config = require("../config.json");
var magento = require('../lib/magento.js')(_config);


exports.updateAttribute =  function(req, res){
  let db = req.db;
  const ownerId = req.decoded._id;
  let id = req.params.id;
  let name = req.body.name;

  db.collection('attibute').findOneAndUpdate(
    { owner: ownerId, "categories.name": name },
    { $set: { "attibute.$.label": label } },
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


exports.syncAttributes = function(req, res){
  let db = req.db;
  categories = [];
  var result = [];
  const ownerId = req.decoded._id;

  db.collection('product').find({owner: ownerId}).toArray(function (error, items) {
    if(error){
      return res.status(400).send({
        message: error
      });
    }
    else{
      items.map(elements =>
        elements.attributes.map(att =>
          db.collection('attribute').update(
            { owner: ownerId },
            { $addToSet: { attributes: att.key } },
            { upsert: true },
            function(err, result) {
              if(err){
                  console.log(err);
              }else
                return;
            }
          )
        )
      );
    }
  });
};

exports.getAttributes =  function(req, res){
  let db = req.db;
  var result = [];
  const ownerId = req.decoded._id;

  db.collection('attribute').findOne({ owner: ownerId }, function(err, items) {
    if(err){
      return res.status(400).send({
        message: err
      });
    }
    else{
       return res.json(items.attributes);
    }
  });
};