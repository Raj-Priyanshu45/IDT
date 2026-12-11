package idt.support;

import jakarta.persistence.*;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = { "orderRef", "item" }))
class ReturnRequest {

    @Id
    String id;

    @Column(name = "orderRef")
    String orderRef;

    String item;
    String reason;
    String status;
}
