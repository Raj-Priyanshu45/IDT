package idt.support;

import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class ChatService {

    record Summary(long id, String title, String status, Instant updatedAt) {}

    record View(
        long id,
        String title,
        String status,
        List<ChatMessage> messages,
        List<String> suggestions,
        Ticket ticket
    ) {}

    static final List<String> START = List.of(
        "Track an order",
        "Start a return",
        "Refund status",
        "Talk to a person"
    );
    static final List<String> REASONS = List.of("Damaged item", "Wrong item", "Changed my mind");
    private final Conversations conversations;
    private final Messages messages;
    private final OrderService orders;
    private final FaqService faqs;
    private final TicketService tickets;

    ChatService(
        Conversations conversations,
        Messages messages,
        OrderService orders,
        FaqService faqs,
        TicketService tickets
    ) {
        this.conversations = conversations;
        this.messages = messages;
        this.orders = orders;
        this.faqs = faqs;
        this.tickets = tickets;
    }

    @Transactional(readOnly = true)
    List<Summary> list() {
        return conversations
            .findAllByOrderByUpdatedAtDesc()
            .stream()
            .map(c -> new Summary(c.id, c.title, c.status, c.updatedAt))
            .toList();
    }

    @Transactional
    View start(String initial) {
        Conversation c = conversations.save(new Conversation());
        say(
            c,
            "ASSISTANT",
            "Welcome to Relay. I’m a rule-based shopping assistant. I can check orders, arrange returns and send unresolved issues to the demo support team."
        );
        if (initial != null && !initial.isBlank()) respond(c, SupportError.text(initial, 1000));
        return view(c);
    }

    @Transactional
    View send(long id, String text) {
        Conversation c = conversations
            .lockById(id)
            .orElseThrow(() -> new SupportError("Conversation not found.", 404));
        if (c.status.equals("RESOLVED")) throw new SupportError(
            "This ticket is resolved. Start another conversation for a new issue.",
            409
        );
        respond(c, SupportError.text(text, 1000));
        return view(c);
    }

    @Transactional(readOnly = true)
    View get(long id) {
        return view(
            conversations.findById(id).orElseThrow(() -> new SupportError("Conversation not found.", 404))
        );
    }

    private View view(Conversation c) {
        return new View(
            c.id,
            c.title,
            c.status,
            messages.findByConversationIdOrderByIdAsc(c.id),
            suggestions(c),
            tickets.forConversation(c.id)
        );
    }

    private void say(Conversation c, String speaker, String body) {
        c.updatedAt = Instant.now();
        messages.save(new ChatMessage(c.id, speaker, body));
    }

    private String prompt(Conversation c, String stage, String line) {
        c.stage = stage;
        return line;
    }

    private List<String> suggestions(Conversation c) {
        if (!c.status.equals("ASSISTANT")) return List.of();
        return switch (c.stage) {
            case "TRACK", "CANCEL", "RETURN", "REFUND" -> OrderService.SAMPLES;
            case "RETURN_ITEM" -> orders
                .lookup(c.orderRef)
                .map(OrderService.OrderInfo::items)
                .orElse(List.of());
            case "RETURN_REASON" -> REASONS;
            case "RETURN_CONFIRM" -> List.of("Confirm return", "Keep my item");
            case "CANCEL_CONFIRM" -> List.of("Confirm cancellation", "Keep my order");
            case "PRODUCT" -> OrderService.PRODUCTS.stream().map(OrderService.Product::name).toList();
            case "HANDOFF_REASON" -> List.of();
            default -> START;
        };
    }

    private void respond(Conversation c, String text) {
        if (c.title.equals("New conversation")) c.title =
            text.length() > 55 ? text.substring(0, 52) + "…" : text;
        say(c, "CUSTOMER", text);
        if (c.status.equals("HUMAN")) return;
        String response = answer(c, text);
        say(c, "ASSISTANT", response);
    }

    private static boolean matches(String q, String regex) {
        return q.matches("(?s).*(" + regex + ").*");
    }

    private String answer(Conversation c, String text) {
        String q = text.toLowerCase(Locale.ROOT).replace('’', '\'');
        if (q.equals("start over") || q.startsWith("keep my")) {
            c.misses = 0;
            return prompt(c, "HOME", "No changes were made. What would you like help with?");
        }
        if (c.stage.equals("HANDOFF_REASON")) {
            Ticket ticket = tickets.open(c, text);
            return (
                "Ticket " + ticket.id + " is open. The demo agent can read this conversation and reply here."
            );
        }
        if (matches(q, "human|agent|person|someone|representative|escalat|specialist")) return prompt(
            c,
            "HANDOFF_REASON",
            "A person can investigate issues outside my order and FAQ rules. Please describe the problem for the support ticket."
        );
        if (c.stage.equals("CANCEL_CONFIRM") || c.stage.equals("RETURN_CONFIRM")) {
            boolean cancelling = c.stage.equals("CANCEL_CONFIRM");
            if (
                q.matches(
                    "(?:no(?:,? thanks)?|nope|never ?mind|(?:please )?(?:don't|do not) (?:confirm|cancel|return)(?: .*)?)[.!]?"
                )
            ) {
                return prompt(c, "HOME", "Your order is unchanged. What else can I help with?");
            }
            String requested = cancelling ? "cancellation" : "return";
            if (q.matches("(?:yes(?:,? please)?|go ahead|confirm(?: (?:the )?" + requested + ")?)[.!]?")) {
                String result = cancelling
                    ? orders.cancel(c.orderRef)
                    : orders.requestReturn(c.orderRef, c.item, c.reason);
                return prompt(c, "HOME", result);
            }
            return "Choose Confirm " + requested + " to proceed, or keep your item.";
        }
        if (c.stage.equals("RETURN_ITEM")) {
            var item = orders
                .lookup(c.orderRef)
                .orElseThrow()
                .items()
                .stream()
                .filter(i -> i.equalsIgnoreCase(text))
                .findFirst();
            if (item.isPresent()) {
                c.item = item.get();
                return prompt(
                    c,
                    "RETURN_REASON",
                    "Why would you like to return " + c.item + "? Choose a reason or describe it briefly."
                );
            }
        }
        if (c.stage.equals("RETURN_REASON")) {
            if (text.length() > 160) return "Keep the reason within 160 characters.";
            c.reason = text;
            return prompt(
                c,
                "RETURN_CONFIRM",
                "Review your return: " +
                    c.orderRef +
                    " · " +
                    c.item +
                    " · " +
                    text +
                    ". Confirm to create your return request."
            );
        }
        var faq = faqs.match(q);
        if (faq.isPresent()) {
            c.misses = 0;
            return prompt(c, "HOME", faq.get().answer());
        }
        String action = null;
        if (matches(q, "cancel|stop my order|call off")) action = "CANCEL";
        else if (matches(q, "refund|money back|reimburse")) action = "REFUND";
        else if (matches(q, "return|send.*back|exchange")) action = "RETURN";
        else if (
            matches(
                q,
                "track|where.*(order|package|parcel|delivery)|status|when.*arriv|delivery date|shipping|order lookup"
            )
        ) action = "TRACK";
        String ref = OrderService.reference(text);
        if (
            action != null || List.of("TRACK", "CANCEL", "RETURN", "REFUND").contains(c.stage) || ref != null
        ) {
            if (action == null) action = List.of("TRACK", "CANCEL", "RETURN", "REFUND").contains(c.stage)
                ? c.stage
                : "TRACK";
            c.stage = action;
            if (ref == null) return "Which order should I check? Enter an order ID or choose a sample below.";
            var order = orders.lookup(ref);
            if (order.isEmpty()) return (
                "I couldn’t find " + ref + ". Choose one of the four sample orders below."
            );
            c.orderRef = ref;
            c.misses = 0;
            var o = order.get();
            return switch (action) {
                case "CANCEL" -> o.status().equals("Processing")
                    ? prompt(c, "CANCEL_CONFIRM", "Cancel " + ref + " before the reading lamp ships?")
                    : prompt(
                          c,
                          "HOME",
                          "This order is " +
                              o.status().toLowerCase(Locale.ROOT) +
                              ". Only processing orders can be cancelled."
                      );
                case "RETURN" -> o.status().equals("Delivered")
                    ? prompt(c, "RETURN_ITEM", "Which item from " + ref + " would you like to return?")
                    : prompt(c, "HOME", "Returns open after delivery. Try delivered order RL-2051.");
                case "REFUND" -> prompt(c, "HOME", orders.refund(o));
                default -> prompt(c, "HOME", orders.tracking(o));
            };
        }
        for (var p : OrderService.PRODUCTS) {
            if (matches(q, "\\b(?:" + p.terms() + ")\\b")) {
                c.misses = 0;
                return prompt(c, "HOME", p.name() + " · " + p.detail());
            }
        }
        if (matches(q, "product|catalog|item information|sell|material")) return prompt(
            c,
            "PRODUCT",
            "Choose a product to see its details."
        );
        if (matches(q, "hello|^hi$|thank|help topic|^help$")) return prompt(
            c,
            "HOME",
            "I can help with orders, returns, refunds and product questions. What do you need?"
        );
        if (c.stage.equals("RETURN_ITEM")) return "Please choose an item listed on this order.";
        if (++c.misses >= 2) {
            c.misses = 0;
            return prompt(
                c,
                "HANDOFF_REASON",
                "My rules could not identify a solution. Please describe the issue for a specialist and I’ll create a ticket."
            );
        }
        return prompt(
            c,
            "HOME",
            "I couldn’t match that question. Try an order, return or product question, or ask for a person."
        );
    }
}
