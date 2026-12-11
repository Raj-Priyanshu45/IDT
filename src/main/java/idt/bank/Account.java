package idt.bank;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
class Account {

    @Id
    Long id;

    @Column(nullable = false, precision = 14, scale = 2)
    BigDecimal balance;

    protected Account() {}

    Account(BigDecimal balance) {
        this.id = 1L;
        this.balance = balance;
    }
}
