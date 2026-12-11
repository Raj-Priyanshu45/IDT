package idt.support;

import jakarta.persistence.*;

@Entity
class ShopOrder {

    @Id
    String id;

    String status;
    String items;
    String delivery;
    String destination;

    protected ShopOrder() {}

    ShopOrder(String id, String status, String items, String delivery, String destination) {
        this.id = id;
        this.status = status;
        this.items = items;
        this.delivery = delivery;
        this.destination = destination;
    }
}
