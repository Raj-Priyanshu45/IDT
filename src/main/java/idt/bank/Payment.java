package idt.bank;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
public class Payment {

    @Id
    public String id;

    public String kind;
    public String direction;
    public String recipient;
    public String accountRef;
    public String description;

    @Column(precision = 14, scale = 2)
    public BigDecimal amount;

    @Column(precision = 14, scale = 2)
    public BigDecimal balanceAfter;

    public Instant createdAt;

    protected Payment() {}

    Payment(
        String id,
        String kind,
        String direction,
        String recipient,
        String ref,
        String description,
        BigDecimal amount,
        BigDecimal balanceAfter,
        Instant time
    ) {
        this.id = id;
        this.kind = kind;
        this.direction = direction;
        this.recipient = recipient;
        this.accountRef = ref;
        this.description = description;
        this.amount = amount;
        this.balanceAfter = balanceAfter;
        this.createdAt = time;
    }
}
