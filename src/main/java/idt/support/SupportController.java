package idt.support;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = { "http://localhost:5172", "http://127.0.0.1:5172" })
class SupportController {

    private final ChatService chat;
    private final TicketService tickets;
    private final OrderService orders;

    SupportController(ChatService chat, TicketService tickets, OrderService orders) {
        this.chat = chat;
        this.tickets = tickets;
        this.orders = orders;
    }

    record MessageInput(String text) {}

    record Update(String reply, String status) {}

    @GetMapping("/faqs")
    Object faqs() {
        return FaqService.ENTRIES.stream()
            .map(e -> Map.of("category", e.category(), "question", e.question(), "answer", e.answer()))
            .toList();
    }

    @GetMapping("/orders/{id}")
    Object order(@PathVariable String id) {
        return orders.lookup(id).orElseThrow(() -> new SupportError("Sample order not found.", 404));
    }

    @GetMapping("/conversations")
    Object all() {
        return chat.list();
    }

    @PostMapping("/conversations")
    @ResponseStatus(HttpStatus.CREATED)
    Object create(@RequestBody(required = false) MessageInput first) {
        return chat.start(first == null ? null : first.text());
    }

    @GetMapping("/conversations/{id}")
    Object view(@PathVariable long id) {
        return chat.get(id);
    }

    @PostMapping("/conversations/{id}/messages")
    Object send(@PathVariable long id, @RequestBody MessageInput input) {
        return chat.send(id, input.text());
    }

    @GetMapping("/tickets")
    Object tickets() {
        return tickets.list();
    }

    @GetMapping("/tickets/{id}")
    Object ticket(@PathVariable String id) {
        return chat.get(tickets.find(id).conversationId);
    }

    @PatchMapping("/tickets/{id}")
    Object agent(@PathVariable String id, @RequestBody Update input) {
        tickets.update(id, input.reply(), input.status());
        return ticket(id);
    }
}
