//get list of products
module.exports = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  const limit = req.query.limit ? req.query.limit : 100;
  const page = req.query.page ? parseInt(req.query.page) * limit - limit : 0;
  const sortBy = req.query.sortBy ? req.query.sortBy : 'id';
  const direction = req.query.direction ? parseInt(req.query.direction=='asc'? 1 : -1) : -1;
  let filter = [];
  let currentSort={};
  currentSort[sortBy] = direction;

  handleQuery();

  db.collection('product').find({ owner: ownerId,  $and: filter }).count(function(err, count){
    db.collection('product').find({owner: ownerId, $and: filter}).sort(currentSort).limit(limit).skip(page).toArray(function(err, items) {
      if(err)
        return res.json(err);
      else
        return res.json(
          {
            products: items.map(item =>
              {
                return {
                  id: item.id,
                  sku: item.sku,
                  status: item.status,
                  name: item.name,
                  description: item.description,
                  image: item.images[0],
                  categories: item.categories,
                  price: item.price,
                  qty: item.qty,
                  status: item.marketplaces && item.marketplaces.mercadolivre?'Conectado':'Desconectado',
                  marketplaces: getAllProperties(item.marketplaces)
                }
              }),
            total: count,
            pages: Math.ceil(count/limit)
          }
        );
    });
  });

  function handleQuery(){
    req.query.priceTo ? filter.push({ price: { $lte: parseFloat(req.query.priceTo) }}) : null;
    req.query.priceFrom ? filter.push({ price: { $gte: parseFloat(req.query.priceFrom) }}) : null;
    req.query.qtyTo ? filter.push({ qty: { $lte: parseInt(req.query.qtyTo) }}) : null;
    req.query.qtyFrom ? filter.push({ qty: { $gte: parseInt(req.query.qtyFrom) }}) : null;
    req.query.sku ? filter.push({ sku: {$regex: `.*${req.query.sku}.*`, $options: 'i'} }) : null;
    req.query.name ? filter.push({ name: {$regex: `.*${req.query.name}.*`, $options: 'i'}}) : null;
    req.query.categories && req.query.categories[0] !=''? filter.push({ 'categories.id': { $all:  req.query.categories } }) : null;

    let marketplaces =  req.query.marketplaces;

    if(marketplaces && marketplaces[0]!=''){
      let filterOr =[];

      marketplaces.map(m=>{
        marketplace = {};
        if(m=='none'){
          marketplace['marketplaces'] =  { $eq: {} };
          marketplace['marketplaces'] =  { $exists: false };
        }
        else
          marketplace['marketplaces.'+m] =  { $exists: true };

        filterOr.push(marketplace);
      })
      console.log('aa',filterOr);

      filter.push({ $or: filterOr })
    }

    if(filter.length < 1)
      filter.push({})
  }


  function getAllProperties(obj) {
    let properties = [];
    for (property in obj) {
      properties.push(property);
    }
    return(properties);
  }

};