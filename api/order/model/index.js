const Joi = require('joi');
const db = require('../../../service/db');

exports.findAll = async (ownerId, filter, sortBy = { _id: -1 }, limit = Number.MAX_SAFE_INTEGER, page = 0) => {
  const sortByModel = {};
  Object.keys(sortBy).forEach((key) => sortByModel["entries." + key] = sortBy[key]);
  try {
    //const count =  await db.collection('orders').find({ owner: ownerId, $and: filter }).countAsync();
    //const orders = await db.collection('orders').find({ owner: ownerId, $and: filter }).sort(sortBy).limit(limit).skip(page).toArrayAsync();
    const ordersCount = await db.collection('orders').aggregateAsync([{
      $match: { owner: ownerId, $and: filter }
    },
    {
      $addFields: {
        referenceId: { $ifNull: ["$packId", '$id'] }
      }
    },
    {
      $group: {
        _id: "$referenceId"
      }
    },
    {
      $count: "count"
    }
    ]);

    const ordersHandled = await db.collection('orders').aggregateAsync([{
      $match: { owner: ownerId, $and: filter }
    },
    {
      $addFields: {
        referenceId: { $ifNull: ["$packId", '$id'] }
      }
    },
    {
      $group: {
        _id: "$referenceId",
        orderItems: { $push: { $arrayElemAt: ["$orderItems", 0] } },
        entries: { $push: "$$ROOT" },
        count: { $sum: 1 }
      }
    },
    { $sort: sortByModel },
    { $skip: page },
    { $limit: limit }
    ], { allowDiskUse: true }
    );

    const count = ordersCount[0].count;
    const tpages = Math.ceil(count / limit);

    return { orders: mapOrder(ordersHandled), total: count, pages: tpages }
  } catch (err) {
    return { error: true, message: err.message }
  }


  function mapOrder(orders) {
    const result = orders.map(o => {
      return Object.assign({}, o.entries[0], { id: o.entries[0].referenceId, orderItems: o.orderItems, total: getTotal(o) });
    });

    return result;

  }

  function getTotal(order) {
    return parseFloat(order.entries[0].shippingCost) + order.orderItems.reduce((total, i) => total + i.specialPrice * i.qty, 0);
  }

};

// .aggregate([

//   {
//       $match: { "owner": "5bfbeee03ebf1a077d6082eb" }
//   },
//   {
//     $project: { 
//       document: "$$ROOT", packId: {$ifNull:["$packId", "$id"]}
//     } 
//   },
//   { 
//     $group: {
//             _id: "$packId",
//             count: { $sum: 1 },
//             data: {$push:"$$ROOT" }
//            }
//   }])

exports.findNotSyncedMagento = async (ownerId) => {
  // const orders = await db.collection('orders').find(
  //   {
  //     owner: ownerId,
  //     $or:[
  //       { sync: {$exists: false} },
  //       { sync:'error' },
  //       { sync:'pending' }
  //     ]
  //   }
  // ).toArrayAsync();

  const result = await this.findAll(ownerId, [
    {
      $or: [
        { sync: { $exists: false } },
        { sync: 'error' },
        { sync: 'pending' }
      ]
    }
  ]);

  return result.orders;

};


exports.findNotSyncedNfe = async (ownerId) => {
  const orders = await db.collection('orders').find(
    {
      owner: ownerId,
      'info.nfe': { $exists: true },
      'info.nfe.key': { $ne: null },
      $or: [
        { nfeStatus: { $exists: false } },
        { nfeStatus: 'error' }
      ]
    }
  ).toArrayAsync();

  return orders;
};


exports.findHasNotExternalId = async (ownerId) => {
  const orders = await db.collection('orders').find(
    {
      owner: ownerId,
      $or: [
        { externalId: { $exists: false } },
        { externalId: 'error' },
        { externalId: 'pending' }
      ]
    }
  ).toArrayAsync();

  return orders;

};

exports.updateExternalId = async (orderId, packId, currentExternalId, currentMessage) => {
  db.collection('orders').updateAsync({ _id: orderId, $or: [{ packId: packId }] },
    {
      $set: { externalId: currentExternalId },
      $push: { logs: { dateCreated: new Date(), from: 'hobox', to: 'magento', message: currentMessage } }
    }
  );
};


exports.updateInfo = async (orderId, packId, infoData, currentMessage) => {
  db.collection('orders').updateAsync({ _id: orderId, $or: [{ packId: packId }] },
    {
      $set: { info: infoData },
      $push: { logs: { dateCreated: new Date(), from: 'magento', to: 'hobox', message: currentMessage } }
    }
  );
};


exports.updateSyncStatus = async (orderId, packId, currentSync, hoboxCode, currentMessage) => {
  db.collection('orders').updateAsync({ _id: orderId, $or: [{ packId: packId }] },
    {
      $set: { sync: currentSync, code: hoboxCode },
      $push: { logs: { dateCreated: new Date(), from: 'hobox', to: 'magento', message: currentMessage } }
    }
  );
};

exports.updateInvoiceStatus = async (orderId, packId, currentInvoice, currentMessage) => {
  db.collection('orders').updateAsync(
    { _id: orderId, $or: [{ packId: packId }] },
    {
      $set: { invoiced: currentInvoice },
      $push: { logs: { dateCreated: new Date(), from: 'hobox', to: 'magento', message: currentMessage } }
    }
  );

};

exports.updateNfeStatus = async (orderId, currentStatus, currentMessage) => {
  db.collection('orders').updateAsync(
    { _id: orderId },
    {
      $set: { nfeStatus: currentStatus },
      $push: { logs: { dateCreated: new Date(), from: 'hobox', to: 'mercadolivre', message: currentMessage } }
    }
  );

};

exports.updateCanceledStatus = async (orderId, packId, currentStatus, currentMessage) => {
  db.collection('orders').updateAsync(
    { _id: orderId, $or: [{ packId: packId }] },
    {
      $set: { canceled: currentStatus },
      $push: { logs: { dateCreated: new Date(), from: 'hobox', to: 'magento', message: currentMessage } }
    }
  );

};

exports.findForInfo = async (ownerId) => {
  let date = new Date(new Date().setDate(new Date().getDate() - 30));
  const orders = await db.collection('orders').find(
    {
      owner: ownerId,
      dateCreated: {
        $gte: date
      },
      $or: [{ 'info.nfe': { $exists: false } }, { 'info.nfe.key': null }],
      sync: 'ok',
      invoiced: true
    }
  ).toArrayAsync();
  return orders;
};

exports.findForInvoice = async (ownerId) => {
  const orders = await db.collection('orders').find({ owner: ownerId, 'status.value': 'processing', sync: 'ok', $or: [{ invoiced: false }, { invoiced: { $exists: false } }] }).toArrayAsync();
  return orders;
};

exports.findForCanceled = async (ownerId) => {
  const orders = await db.collection('orders').find({ owner: ownerId, 'status.value': 'canceled', sync: 'ok', $or: [{ canceled: false }, { canceled: { $exists: false } }] }).toArrayAsync();
  return orders;
};

exports.updateOrder = (ownerId, order, cb) => {
  db.collection('orders').update(
    { id: order.id, owner: ownerId },
    {
      $set: order,
      $setOnInsert: { sync: 'pending' }
    },
    { upsert: true },
    cb
  );
};