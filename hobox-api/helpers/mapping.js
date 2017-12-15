
exports.mercadolivreStatus = function(){
    let mapping = [
        {
            hobox: 'pending_payment',
            'status': 'payment_required'
        },
        {
            hobox: 'payment_review',
            'status': 'payment_in_process'
        },
        {
            hobox: 'processing',
            'status': 'confirmed'
        },
        {
            hobox: 'processing',
            'status': 'paid'
        },
        {
            hobox: 'cancelled',
            'status': 'cancelled'
        },
        {
           hobox: 'complete',
           'status': 'shipped'
        },
        {
            hobox: 'complete',
            'status': 'delivered'
         },
         {
            hobox: 'complete',
            'status': 'closed'
         }
    ];
   
    return mapping;
};

exports.getMercadoLivreStatus = function(mappedOrderStatus, statusOrder, statusShipping){
    let size = mappedOrderStatus.length;
    let currentStatus = undefined;
    for(let i=0; i<size; i++){
        if(mappedOrderStatus[i].status === statusShipping){
             currentStatus = mappedOrderStatus[i].hobox;
             return currentStatus;
        }
        else{ 
            if(mappedOrderStatus[i].status === statusOrder)
                currentStatus = mappedOrderStatus[i].hobox;
            if(i==size-1)
                return currentStatus;
        }
    }

};

exports.hoboxStatus = [
    {
        value:'pending_payment',
        label:'Pagamento pendente'        
    },
    {
        value: 'payment_review',
        label: 'Pagamento em análise'
    },
    {
        value: 'processing',
        label: 'Processando'
    },
    {
        value: 'cancelled',
        label: 'Cancelado'
    },
    {
       value: 'complete',
       label: 'Completo'
    }
];
