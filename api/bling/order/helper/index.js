module.exports.parser = (originalOrder,owner) => {
    console.log(originalOrder);
    const order = {

        owner: owner,
        id: originalOrder.pedido.numeroPedidoLoja,
        plataform: originalOrder.pedido.tipoIntegracao,
        dateCreated: new Date(originalOrder.data),
        dateUpdated: new Date(),
        dateClosed: new Date(originalOrder.dataSaida),
        shippingMethod: 'Desconhecido',
        shippingCost: originalOrder.pedido.valorfrete,
        sellerShippingCost: originalOrder.pedido.valorfrete,
        tracking_number: '',
        shippingId: null,
        buyer: parserCustomer(originalOrder.pedido.cliente),
        orderItems: parserItems(originalOrder.pedido.itens),
        total: originalOrder.pedido.totalvenda,
        shippingAddress : parserShippingAddress(originalOrder.pedido.transporte.enderecoEntrega),
        billingAddress : parserCustomerAddress(originalOrder.pedido.cliente),
        packId : originalOrder.pedido.numeroOrdemCompra
        
    }

    return order;

}

function parserCustomer(originalCustomer){
    return {
        firstName: originalCustomer.nome.split(' ').slice(0, -1).join(' '),
        lastName: originalCustomer.nome.split(' ').slice(-1).join(' '),
        nickname: '',
        email: originalCustomer.email,
        vatNumber:originalCustomer.cnpj,
        phones: [
            `${originalCustomer.fone}`,
            `${originalCustomer.celular}`
        ],
    }
}

function parserCustomerAddress(originalAddress){
    return{
        street: originalAddress.endereco,
        number: originalAddress.numero,
        neighborhood: originalAddress.bairro,
        complement: originalAddress.complemento,
        city: originalAddress.cidade,
        region:  { id: originalAddress.estado, name: originalAddress.estado },
        postcode: originalAddress.cep,
        country: { id: 'BR', name:"Brasil" },
        phone: originalAddress.fone,
   }
}

function parserShippingAddress(originalAddress){
    return{
        street: originalAddress.endereco,
        number: originalAddress.numero,
        neighborhood: originalAddress.bairro,
        complement: originalAddress.complemento,
        city: originalAddress.cidade,
        region:  { id: originalAddress.estado, name: originalAddress.estado },
        postcode: originalAddress.cep,
        country: { id: 'BR', name:"Brasil" },
        phone: '',
   }
}

function parserItems(originalItems){
    console.log('items',originalItems);
    return originalItems.map(e=> {
        return {
            sku: e.item.codigo,
            qty: e.item.quantidade,
            name: e.item.descricao,
            price: parseFloat(e.item.valorunidade),
            specialPrice: parseFloat(e.item.valorunidade - e.item.descontoItem)
        }
    });  
}