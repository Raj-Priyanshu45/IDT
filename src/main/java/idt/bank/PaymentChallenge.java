package idt.bank;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
class PaymentChallenge {

    @Id
    String id;

    String sessionId;
    String kind;
    String recipient;
    String accountRef;
    String description;
    String otp;

    @Column(precision = 14, scale = 2)
    BigDecimal amount;

    Instant expiresAt;
}
