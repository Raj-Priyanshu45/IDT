package idt.support;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class Ticket {

    @Id
    public String id;

    @Column(unique = true, nullable = false)
    public Long conversationId;

    @Column(length = 1000)
    public String issue;

    public String status;
    public Instant updatedAt;

    protected Ticket() {}
}
