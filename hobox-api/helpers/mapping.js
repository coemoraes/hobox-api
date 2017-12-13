
exports.mercadolivreStatus = function(){
    let mapping = [
        {
            hobox: 'pending_payment',
            status: 'payment_required'
        },
        {
            hobox: 'payment_review',
            status: 'payment_in_process'
        },
        {
            hobox: 'processing',
            status: 'confirmed'
        },
        {
            hobox: 'processing',
            status: 'paid'
        },
        {
            hobox: 'cancelled',
            status: 'cancelled'
        },
        {
           hobox: 'complete',
           status: 'shipped'
        },
        {
            hobox: 'complete',
            status: 'delivered'
         },
         {
            hobox: 'complete',
            status: 'closed'
         }
    ];
   
    return mapping;
};

exports.getMercadoLivreStatus = function(status){
    let mapping = mercadolivreStatus();
    let filtered = mapping.filter(function(elem){ 
        if(elem.status === status)
          return elem.hobox; 
    });
    return filtered;
};
