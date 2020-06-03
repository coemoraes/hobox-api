const ObjectId = require('mongodb').ObjectId;

module.exports = function(req, res){
  let db = req.db;
  const id = req.params.id.length === 24 ? ObjectId(req.params.id) : JSON.parse(req.params.id);
  const ownerId = req.decoded._id;
  console.log('req',req.body);
  const attributesUpdated =  req.body.mappedAttributes;
  console.log(attributesUpdated);

  db.collection('plataform').update(
      { _id: id, owner: ownerId },
      {
          $addToSet:{ mappedAttributes: { $each: attributesUpdated } }
      },
      function(err, result) {
          if (err) {
              res.status(400).send(err);
          }else
             res.status(200).send('updated');
      }
  );
};