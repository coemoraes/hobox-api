
module.exports =  function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  const id = req.params.id;
  const name = req.body.name;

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