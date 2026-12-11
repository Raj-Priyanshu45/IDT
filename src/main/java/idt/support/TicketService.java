package idt.support;

import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class TicketService {

    final Tickets tickets;
    final Conversations conversations;
    final Messages messages;

    TicketService(Tickets tickets, Conversations conversations, Messages messages) {
        this.tickets = tickets;
        this.conversations = conversations;
        this.messages = messages;
    }

    Ticket open(Conversation c, String issue) {
        Ticket t = new Ticket();
        t.id = "RS-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        t.conversationId = c.id;
        t.issue = issue;
        t.status = "OPEN";
        t.updatedAt = Instant.now();
        c.status = "HUMAN";
        c.stage = "HOME";
        return tickets.save(t);
    }

    List<Ticket> list() {
        return tickets.findAllByOrderByUpdatedAtDesc();
    }

    Ticket forConversation(long id) {
        return tickets.findByConversationId(id).orElse(null);
    }

    Ticket find(String id) {
        return tickets.findById(id).orElseThrow(() -> new SupportError("Ticket not found.", 404));
    }

    @Transactional
    void update(String id, String reply, String status) {
        Ticket t = find(id);
        Conversation c = conversations.lockById(t.conversationId).orElseThrow();
        if (c.status.equals("RESOLVED")) throw new SupportError("This ticket is already resolved.", 409);
        if (
            status != null && !List.of("OPEN", "IN_PROGRESS", "RESOLVED").contains(status)
        ) throw new SupportError("Choose a valid status.", 400);
        if (reply != null) messages.save(new ChatMessage(c.id, "AGENT", SupportError.text(reply, 1000)));
        if (reply == null && status == null) throw new SupportError("Add a reply or choose a status.", 400);
        String next = status != null ? status : t.status.equals("OPEN") ? "IN_PROGRESS" : t.status;
        if (!next.equals(t.status)) messages.save(
            new ChatMessage(
                c.id,
                "SYSTEM",
                "Ticket " + t.id + " is now " + next.toLowerCase(Locale.ROOT).replace('_', ' ') + "."
            )
        );
        t.status = next;
        t.updatedAt = Instant.now();
        c.updatedAt = t.updatedAt;
        if (next.equals("RESOLVED")) c.status = "RESOLVED";
    }
}
