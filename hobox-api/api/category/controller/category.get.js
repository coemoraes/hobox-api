module.exports =  function(req, res){
  const db = req.db;
  let result = [];
  const ownerId = req.decoded._id;

  db.collection('category').findOne({ owner: ownerId }, function(err, items) {
    if(err){
      return res.status(400).send({
        message: err
      });
    }
    else{
      result = items? items.categories : [];
      return res.json(result);
    }
  });
};
