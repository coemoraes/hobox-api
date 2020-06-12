const Payment = require('../model');
const User = require('../../user/userModel');
const UserHelper = require('../../user/helper');
const CONST =  require('../constants');
const EbanxAdapter =  require('../adapter/ebanx');

const isError = (result, action) =>{
    return result.error? result : action;
}

const runRequest = async (user, paymentId) =>{
    let request = new EbanxAdapter(paymentId);
    let result = 'free';
    if(user.plan){
        result = await request.create(user,CONST.Plan.value);
    }
   return result;
}

const updatePayment = async (paymentId,result) =>{
    let params = result.payment;
    if(result === 'free'){
        params = {
            hash:'0',
            status: CONST.Ebanx.status.confirmed,
            confirm_date: new Date(),
            due_date: new Date(),
            amount_br: '0.00',
            payment_type_code: 'free'

        }
    }
        
    return await Payment.update(paymentId,params);
};

module.exports =  async (req, res) => {
  const ownerId = req.decoded._id;
  const shouldCancel = req.body.cancel === true ? true : false;

  let result = null;
  const user = await User.getCurrentUser(ownerId);
  if(UserHelper.Plan.planExist(user.plan) && !!!UserHelper.Plan.isCanceled(user.plan)){
    if(shouldCancel){
        await User.Plan.updatePlanByOwner(ownerId,{canceled:true});
        result = 'subscribe has canceled';
    }
  }  
  else if(UserHelper.Plan.isCanceledAndActivated(user.plan)){     
     await User.Plan.updatePlanByOwner(ownerId,{canceled:false});
  }

  if(result===null){

    let paymentId = await Payment.createPayment(ownerId);
    result = await isError(paymentId,runRequest(user,paymentId));
    let response = await isError(result,updatePayment(paymentId,result));
    if(response.error)
        result= response;
  }
  

   return result.error ? res.status(400).send(result) : res.json(result);

};