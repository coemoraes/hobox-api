const data = require('../data');

module.exports =  function(req, res){
  const attributes = data.attributes;

  attributes ? res.json(attributes) : res.status(400).send({ message: 'empty attributes' });

};


