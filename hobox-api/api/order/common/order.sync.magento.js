const syncLog = require('../../../service/syncLog');
const parser = require('../parser');
const db = require('../../../service/db');
const magento = require('../../../service/magento');
const ObjectId = require('mongodb').ObjectId;
const logger = require('../../../service/winston');
const Promise = require("bluebird");


module.exports = async (platform,cb) => {
  let controller = -1;
  //const clear = await db.collection('orders').updateAsync({ owner: platform.owner}, {$unset: { sync: ""}},{ multi:true });
  const orders = await db.collection('orders').find({ owner: platform.owner }).toArrayAsync();


  try{
    controlSync();
    cb(null,'success');
  }catch(err){
    cb('error dentro cb '+err,null);
  }

  function controlSync(){
    controller = controller + 1;
    if(controller < orders.length)
      handleOrdersToMagento(orders[controller]);
  }


  async function handleOrdersToMagento(order){
      if(order.sync!='ok'){
          let  formatedOrder = parser.magento.formatOrder(order);
          sendOrderToMagento(formatedOrder);
      }else{
        controlSync();
      }
  }

  async function sendOrderToMagento(formatedOrder){
      magento(platform).xmlrpc.auto.integrator.order.create(
        'default',
        JSON.stringify(formatedOrder),
        handleResponse
      );
  }

  function handleResponse(err,res){
    if(err){
      console.log('entrou cathc');
    }else{
      console.log('res',res);
      updateOrderHobox(res);
      controlSync();
    }
  }

  function updateOrderHobox(res = []){
    const order = orders[controller];
    let errors = res;
    let currentMessage = 'ok';
    let currentSync = 'ok';
    let hoboxCode = order.plataform + '-' + order.id;

    if(errors.length > 0){
      currentMessage = errors[0];
      currentMessage !== 'Pedido já importado' ? currentSync = 'error' : '';
    }

    db.collection('orders').updateAsync({ _id: order._id },
      {
          $set : { sync: currentSync, code: hoboxCode},
          $push: { logs: { dateCreated: new Date(), from:'hobox', to:'magento', message: currentMessage } }
      }
    );
  }

}