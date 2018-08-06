//list orders

module.exports = function(req, res){
  let db = req.db;
  let ownerId = req.decoded._id;
  const limit = req.query.limit ? req.query.limit : 100;
  const page = req.query.page ? parseInt(req.query.page) * limit - limit : 0;
  let filter = [];

  handleQuery();

  db.collection('orders').find({ owner: ownerId, $and: filter }).count(function(err, count){
      db.collection('orders').find({ owner: ownerId, $and: filter }).sort({id:-1}).limit(limit).skip(page).toArray(
          function(err, orders){
              if(err)
                res.json(err);
              else{
                  let tpages = Math.ceil(count/limit);
                  res.json({orders: orders, total: count, pages: tpages});
              }
          }
      );
  });

  function handleQuery(){
    console.log(' req.query.status ', req.query.status );
    console.log(' req.query.customer ', req.query.customer );

    req.query.marketplaces ? filter.push({ plataform: { $in:  req.query.marketplaces } }) : null;
    req.query.status && req.query.status[0] !='' ? filter.push({ 'status.value': { $in: req.query.status } }) : null;
    req.query.trackingNumber ? filter.push({ 'tracking_number': { $regex: `.*${req.query.trackingNumber}.*`, $options: 'i'} }) : null;
    req.query.priceFrom ? filter.push({ total: { $gte: parseFloat(req.query.priceFrom) }}) : null;
    req.query.priceTo ? filter.push({ total: { $lte: parseFloat(req.query.priceTo) }}) : null;
    req.query.datetimeFrom ? filter.push({ dateCreated: { $lte: req.query.datetimeFrom }}) : null;
    req.query.datetimeTo ? filter.push({ dateCreated: { $gte: req.query.datetimeTo }}) : null;
    req.query.customer ? filter.push({ $or:[
      {'buyer.firstName': { $regex: `.*${req.query.customer}.*`, $options: 'i'} },
      {'buyer.lastName': { $regex: `.*${req.query.customer}.*`, $options: 'i'} }
    ]}) : null;
    req.query.sync ? filter.push({
      sync : { $in:  req.query.sync }
    }) : null;

    if(filter.length < 1)
      filter.push({})
  }
};