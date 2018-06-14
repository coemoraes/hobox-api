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
  const orders = await db.collection('orders').find({ owner: platform.owner, 'status.value':'processing', sync:'ok', $or:[ { invoiced: false },{ invoiced: { $exists: false } }] }).toArrayAsync();


  try{
    controlSync();
    //cb(null,'success');
  }catch(err){
    cb('error dentro cb '+err,null);
  }

  function controlSync(){
    controller = controller + 1;
    if(controller < orders.length)
      handleOrdersToMagento(orders[controller]);
  }


  async function handleOrdersToMagento(order){
    let  formatedOrder = parser.magento.formatOrder(order);
    invoiceOrderToMagento(formatedOrder.hobox_code);
  }

  async function invoiceOrderToMagento(hoboxCode){
      magento(platform).xmlrpc.auto.integrator.order.invoice(
        hoboxCode,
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
      logger.error({message: err[0], meta:{resource:'order', origin:'hobox', destiny:'magento', owner: order.owner, action: 'invoice order' } });
      syncLog.log({origin: 'hobox',destiny:'magento', resource:'order', status:'fail', owner: order.owner, message: err[0]});
    }else{
      logger.info({message:'invoiced', meta:{resource:'order', origin:'hobox', id: order.id, action:'invoice order', destiny:'magento', owner: order.owner} } );
      syncLog.log({origin: 'hobox', destiny:'magento',id: order.id, resource:'order', status:'success', owner: order.owner, message:'invoice order'})
    }
  }

  function updateOrderHobox(res = []){
    const order = orders[controller];
    let errors = res;
    let currentMessage = 'invoiced';
    let currentInvoice = true;

    if(errors.length > 0){
      currentMessage = errors[0];
      currentInvoice = false;
    }

    setLogs(errors);

    db.collection('orders').updateAsync({ _id: order._id },
      {
          $set : { invoiced: currentInvoice },
          $push: { logs: { dateCreated: new Date(), from:'hobox', to:'magento', message: currentMessage } }
      }
    );
  }

}