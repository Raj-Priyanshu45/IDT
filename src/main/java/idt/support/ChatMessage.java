package idt.support;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public Long conversationId;
    public String speaker;

    @Column(length = 2400, nullable = false)
    public String body;

    public Instant sentAt;

    protected ChatMessage() {}

    ChatMessage(long id, String speaker, String text) {
        this.conversationId = id;
        this.speaker = speaker;
        this.body = text;
        this.sentAt = Instant.now();
    }
}
