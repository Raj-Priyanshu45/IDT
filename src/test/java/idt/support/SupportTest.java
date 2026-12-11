package idt.support;

import static org.assertj.core.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:relaytest")
@Transactional
class SupportTest {

    @Autowired
    ChatService chat;

    @Autowired
    OrderService orders;

    @Autowired
    TicketService tickets;

    @Test
    void orderLookup() {
        assertThat(orders.lookup("rl-2051").orElseThrow().items()).contains("Stoneware mug set");
        assertThat(orders.lookup("RL-9999")).isEmpty();
    }

    @Test
    void interpretsTrackingAndFaq() {
        var c = chat.start("where is my package RL-2048?");
        assertThat(c.messages().getLast().body).contains("Out for delivery", "Canvas weekender");
        assertThat(chat.send(c.id(), "my payment failed").messages().getLast().body).contains("checkout");
    }

    @Test
    void escalationAndAgentResolutionPreserveHistory() {
        var c = chat.start("I need a human");
        assertThat(c.ticket()).isNull();
        var handoff = chat.send(c.id(), "My parcel is missing");
        assertThat(handoff.ticket().status).isEqualTo("OPEN");
        tickets.update(handoff.ticket().id, "I have checked the delivery note.", "RESOLVED");
        var result = chat.get(c.id());
        assertThat(result.status()).isEqualTo("RESOLVED");
        assertThat(result.messages())
            .extracting(m -> m.speaker)
            .contains("CUSTOMER", "ASSISTANT", "AGENT", "SYSTEM");
    }

    @Test
    void returnRequiresItemReasonAndConfirmation() {
        var c = chat.start("return RL-2051");
        chat.send(c.id(), "Cotton napkins");
        chat.send(c.id(), "Wrong item");
        assertThat(chat.send(c.id(), "Confirm return").messages().getLast().body).contains(
            "RET-",
            "Cotton napkins"
        );
        assertThat(chat.send(c.id(), "refund status 2051").messages().getLast().body).contains(
            "Awaiting returned item"
        );
    }

    @Test
    void decliningConfirmationKeepsOrder() {
        var c = chat.start("Please cancel order RL-2060");
        chat.send(c.id(), "I did not say confirm");
        assertThat(orders.lookup("2060").orElseThrow().status()).isEqualTo("Processing");
        chat.send(c.id(), "Don't confirm");
        assertThat(orders.lookup("2060").orElseThrow().status()).isEqualTo("Processing");
        assertThat(chat.get(c.id()).suggestions()).doesNotContain("Confirm cancellation");
    }
}
