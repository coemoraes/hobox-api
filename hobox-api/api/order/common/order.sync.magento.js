const syncLog = require('../../../service/syncLog');
const parser = require('../parser');
const db = require('../../../service/db');
const magento = require('../../../service/magento');
const logger = require('../../../service/winston');
const invoiceOrder = require('./order.invoice.magento');
const helpers = require('./helpers');

module.exports = async (platform,cb) => {
  let controller = -1;

  if(!helpers.isAllowedSendOrderToMagento(platform))
    return;
  //const clear = await db.collection('orders').updateAsync({ owner: platform.owner}, {$unset: { sync: ""}},{ multi:true });
  const orders = await db.collection('orders').find({ owner: platform.owner, $or:[ {sync: {$exists: false} }, {sync:'error' }, {sync:'pending' } ] }).toArrayAsync();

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
      if(order.sync!='ok' && order.status.value!='complete' && order.status.value!='canceled'){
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

  function setLogs(err){
    const order = orders[controller];
    if(err.length > 0){
      logger.error({message: err[0], meta:{resource:'order', origin:'hobox', destiny:'magento', owner: order.owner, action: 'create order' } });
      syncLog.log({origin: 'hobox',destiny:'magento', resource:'order', id: order.id, status:'fail', owner: order.owner, message: err[0]});
    }else{
      logger.info({message:'created', meta:{resource:'order', origin:'hobox', id: order.id, action:'created', destiny:'magento', owner: order.owner} } );
      syncLog.log({origin: 'hobox', destiny:'magento',id: order.id, resource:'order', status:'success', owner: order.owner, message:'created'})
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
      currentMessage !== 'order already imported' ? currentSync = 'error' : '';
    }else{
      invoiceOrder(order, platform,function(err,res){console.log(err,res)});
    }

    setLogs(errors);

    db.collection('orders').updateAsync({ _id: order._id },
      {
          $set : { sync: currentSync, code: hoboxCode},
          $push: { logs: { dateCreated: new Date(), from:'hobox', to:'magento', message: currentMessage } }
      }
    );
  }

}