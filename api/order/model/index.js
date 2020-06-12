const Joi = require('joi');
const db = require('../../../service/db');
const ObjectId = require('mongodb').ObjectId;

exports.findAll = async (ownerId, filter, sortBy, limit, page) => {

  try{
    const count =  await db.collection('orders').find({ owner: ownerId, $and: filter }).countAsync();
    const tpages = Math.ceil(count/limit);
    const orders = await db.collection('orders').find({ owner: ownerId, $and: filter }).sort(sortBy).limit(limit).skip(page).toArrayAsync();
    return { orders: orders, total: count, pages: tpages }
  }catch(err){
    return { error: true, message: err.message }
  }

};

exports.findNotSyncedMagento = async (ownerId) =>{
  const orders = await db.collection('orders').find(
    {
      owner: ownerId,
      $or:[
        { sync: {$exists: false} },
        { sync:'error' },
        { sync:'pending' }
      ]
    }
  ).toArrayAsync();

  return orders;

};


exports.findNotSyncedNfe = async (ownerId) =>{
  const orders = await db.collection('orders').find(
    {
      owner: ownerId,
      'info.nfe': { $exists: true },
      'info.nfe.key': { $ne: null },
      $or:[
        { nfeStatus: {$exists: false} },
        { nfeStatus: 'error' }
      ]
    }
  ).toArrayAsync();

  return orders;
};


exports.findHasNotExternalId = async (ownerId) =>{
  const orders = await db.collection('orders').find(
    {
      owner: ownerId,
      $or:[
        { externalId: {$exists: false} },
        { externalId: 'error' },
        { externalId: 'pending' }
      ]
    }
  ).toArrayAsync();

  return orders;

};

exports.updateExternalId = async(orderId, currentExternalId, currentMessage) => {
  db.collection('orders').updateAsync({ _id: orderId },
    {
        $set : { externalId: currentExternalId },
        $push: { logs: { dateCreated: new Date(), from:'hobox', to:'magento', message: currentMessage } }
    }
  );
};


exports.updateInfo = async(orderId, infoData, currentMessage) => {
  db.collection('orders').updateAsync({ _id: orderId },
    {
        $set : { info: infoData },
        $push: { logs: { dateCreated: new Date(), from:'magento', to:'hobox', message: currentMessage } }
    }
  );
};

exports.updateSyncStatus = async(orderId, currentSync, hoboxCode, currentMessage) => {
  db.collection('orders').updateAsync({ _id: orderId },
    {
        $set : { sync: currentSync, code: hoboxCode},
        $push: { logs: { dateCreated: new Date(), from:'hobox', to:'magento', message: currentMessage } }
    }
  );
};

exports.updateInvoiceStatus = async (orderId, currentInvoice, currentMessage) => {
  db.collection('orders').updateAsync(
    { _id: orderId },
    {
        $set : { invoiced: currentInvoice },
        $push: { logs: { dateCreated: new Date(), from:'hobox', to:'magento', message: currentMessage } }
    }
  );

};

exports.updateNfeStatus = async (orderId, currentStatus, currentMessage) => {
  db.collection('orders').updateAsync(
    { _id: orderId },
    {
        $set : { nfeStatus: currentStatus },
        $push: { logs: { dateCreated: new Date(), from:'hobox', to:'mercadolivre', message: currentMessage } }
    }
  );

};

exports.updateCanceledStatus = async (orderId, currentStatus, currentMessage) => {
  db.collection('orders').updateAsync(
    { _id: orderId },
    {
        $set : { canceled: currentStatus },
        $push: { logs: { dateCreated: new Date(), from:'hobox', to:'magento', message: currentMessage } }
    }
  );

};

exports.findForInfo = async (ownerId)=>{
  let date = new Date(new Date().setDate(new Date().getDate()-30));
  const orders = await db.collection('orders').find(
    { 
      owner: ownerId,
      dateCreated: {
        $gte: date
      },
      $or: [{'info.nfe': { $exists: false }},{'info.nfe.key': null }],
      sync:'ok',
      invoiced: true
    }
  ).toArrayAsync();
  return orders;
};

exports.findForInvoice = async (ownerId)=>{
  const orders = await db.collection('orders').find({ owner: ownerId, 'status.value':'processing', sync:'ok', $or:[ { invoiced: false },{ invoiced: { $exists: false } }] }).toArrayAsync();
  return orders;
};

exports.findForCanceled = async (ownerId)=>{
  const orders = await db.collection('orders').find({ owner: ownerId, 'status.value':'canceled', sync:'ok', $or:[ { canceled: false },{ canceled: { $exists: false } }] }).toArrayAsync();
  return orders;
};

exports.updateOrder = (ownerId, order, cb) =>{
  db.collection('orders').update(
    { id: order.id, owner: ownerId },
    { $set: order,
      $setOnInsert: { sync:'pending' }
    },
    { upsert: true },
    cb
  );
};