const db = require('./index');

module.exports.run =  function(){
  console.log('indexando...');
  db.collection('synclog').createIndex({ "owner": "hashed"});
  //db.collection('synclog').dropIndex( 'dateTime_-1' );
  db.collection('synclog'). createIndex({ "dateTime" : -1 });
  db.collection('synclog'). createIndex({ "id" : 1 });

  db.collection('orders'). createIndex({ "owner" : "hashed" });
  db.collection('orders'). createIndex({ "dateCreated" : -1 });

  db.collection('product'). createIndex({ "owner" : "hashed" });
  db.collection('plataform'). createIndex({ "owner" : "hashed" });
  db.collection('user'). createIndex({ "owner" : "hashed" });
  db.collection('category'). createIndex({ "owner" : "hashed" });
  db.collection('attribute'). createIndex({ "owner" : "hashed" });










}
