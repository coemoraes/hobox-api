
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
            hobox: 'pending_payment',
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

exports.mappedAttributesDefault = function(){
    let mappedAtributes = [
        {
            "marketplaceName" : "title",
            "hoboxName" : "name",
            "options" : null
        },
        {
            "marketplaceName" : "description",
            "hoboxName" : "description",
            "options" : null
        },
        {
            "marketplaceName" : "condition",
            "hoboxName" : "estado_produto",
            "options" : [
                {
                    "hobox" : "",
                    "ml" : "new"
                },
                {
                    "hobox" : "146",
                    "ml" : "used"
                }
            ]
        },
        {
            "marketplaceName" : "available_quantity",
            "hoboxName" : "qty",
            "options" : null
        },
        {
            "marketplaceName" : "price",
            "hoboxName" : "price",
            "options" : null
        },
        {
            "marketplaceName" : "promotional_price",
            "hoboxName" : "special_price",
            "options" : null
        },
        {
            "marketplaceName" : "weight",
            "hoboxName" : "weight",
            "options" : null
        },
        {
            "marketplaceName" : "status",
            "hoboxName" : "status",
            "options" : [
                {
                    "hobox" : 1,
                    "ml" : "active"
                },
                {
                    "hobox" : 0,
                    "ml" : "paused"
                }
            ]
        },
        /* {
            "marketplaceName" : "height",
            "hoboxName" : "volume_altura",
            "options" : null
        },
        {
            "marketplaceName" : "width",
            "hoboxName" : "volume_largura",
            "options" : null
        },
        {
            "marketplaceName" : "length",
            "hoboxName" : "volume_comprimento",
            "options" : null
        },
        {
            "marketplaceName" : "shipping_mode",
            "hoboxName" : "shipment_type",
            "options" : null
        },
        {
            "marketplaceName" : "express_free_shipping",
            "hoboxName" : "frete_gratis",
            "options" : null
        },
        {
            "marketplaceName" : "normal_free_shipping",
            "hoboxName" : "frete_gratis",
            "options" : null
        },
        {
            "marketplaceName" : "custom_free_shipping",
            "hoboxName" : "frete_gratis",
            "options" : null
        },
        {
            "marketplaceName" : "local_pick_up",
            "hoboxName" : "shipment_type",
            "options" : null
        },
        {
            "marketplaceName" : "listing_type_id",
            "hoboxName" : "tipo_anuncioml",
            "options" : [
                {
                    "hobox" : "160",
                    "ml" : "Premium"
                },
                {
                    "hobox" : "157",
                    "ml" : "Diamante"
                },
                {
                    "hobox" : "171",
                    "ml" : "Clássico"
                },
                {
                    "hobox" : "159",
                    "ml" : "Prata"
                }
            ]
        } */
    ];

    return mappedAtributes;
};

exports.getMercadoLivreStatus = function(mappedOrderStatus, statusOrder, statusShipping =''){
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

exports.getMercadoLivreCustomer = function(buyer){

    return {
        firstName: buyer.first_name,
        lastName: buyer.last_name,
        nickname: buyer.nickname,
        email: buyer.email,
        vatNumber: buyer.billing_info.doc_number,
        phones: [
            `${buyer.phone.area_code ? buyer.phone.area_code : ''} ${buyer.phone.number ? buyer.phone.number : ''}`,
            `${buyer.alternative_phone.area_code} ${buyer.alternative_phone.number}`
        ],
    }

};

exports.getMercadoLivreShippingAddress = function(address, customer){
    if(!address){
       return{
            street: 'Não informado',
            number: 'Não informado',
            neighborhood: 'Não informado',
            complement: 'Não informado',
            city: 'Não informado',
            region:  { id: 'SP', name:"São Paulo" },
            postcode: 'Não informado',
            country: { id: 'BR', name:"Brasil" },
            phone: customer.phones[0],
       }
    }
    return {
        street: address.address_line,
        number: address.street_number,
        neighborhood: address.neighborhood.name,
        complement: address.comment,
        city: address.city.name,
        region: address.state,
        postcode: address.zip_code,
        country: address.country,
        phone: address.receiver_phone? address.receiver_phone : customer.phones[0],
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