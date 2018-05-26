module.exports = function(req, res){
  let db = req.db;
  var result = [];
  const ownerId = req.decoded._id;
  const id  = JSON.parse(req.params.id);

  db.collection('plataform').findOne(
      { _id: id, owner: ownerId },
      function(err, plataform) {
          if(err){
              return res.status(400).send({
              message: err.message
              });
          }
          else{
              if(plataform.mappedCategories){
                  console.log(plataform.mappedCategories);
                  res.status(200).json(plataform.mappedCategories);
              }
              else
              res.status(201).send([]);
          }
      }
  );
};