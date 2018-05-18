

//get list of sync-logs or specific by id
module.exports = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  let id = req.query.id? req.query.id: null;

  try{
    let query = {ownerId: ownerId };
    id ? query.id = id : null;
    let result = [];

    result = await db.collection('synclog').find(query).sort({ dateTimeEnd: -1 }).toArrayAsync();
    result = {
      logs: result,
      pages: 10,
      page: 1
    }
    res.json(result);

  }catch(err){
    res.status(400).send(err);
  }
};