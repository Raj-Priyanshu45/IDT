package idt.support;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
class Conversation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    String title = "New conversation";
    String stage = "HOME";
    String status = "ASSISTANT";
    String orderRef;
    String item;
    String reason;
    int misses;
    Instant updatedAt = Instant.now();
}
