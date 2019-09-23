const listeners = require('./listeners');

const category = require('./router');


/* events.on('onAddNewMagentoPlatform',teste );

function teste(owner){
  console.log(owner);
  console.log('o evento disparou');
} */

listeners.run();
module.exports = category;