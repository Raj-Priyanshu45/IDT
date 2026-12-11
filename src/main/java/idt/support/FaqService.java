package idt.support;

import java.util.*;
import org.springframework.stereotype.Service;

@Service
class FaqService {

    record Entry(String category, String question, String answer, String words) {}

    static final List<Entry> ENTRIES = List.of(
        new Entry(
            "Returns",
            "What is the return policy?",
            "Unused items in their original packaging can be returned within 30 days of delivery. Ask to start a return and choose an order.",
            "return policy|return window|how long.*return"
        ),
        new Entry(
            "Delivery",
            "My parcel is missing",
            "Check the delivery note and any safe place named by the courier. A specialist can investigate a missing or damaged parcel with you.",
            "missing|never arrived|not arrived|lost|damaged parcel|delivery problem|late delivery|wrong address"
        ),
        new Entry(
            "Payments",
            "My payment failed",
            "Check the basket total and the payment method shown at checkout. If a charge appears twice, ask for a specialist before trying again.",
            "payment|charged|charge|checkout|paid twice|card declined"
        ),
        new Entry(
            "Account",
            "How do I sign in?",
            "Use the shop’s password reset link with your registered email. Check the spam folder if the email is delayed. Keep your password private.",
            "sign.?in|log.?in|password|account|reset email"
        ),
        new Entry(
            "Shopping",
            "What are the delivery options?",
            "Standard delivery usually takes 3–5 working days after dispatch. Tracking shows the estimate for your own sample order.",
            "delivery option|shipping cost|standard delivery|shipping option"
        ),
        new Entry(
            "Returns",
            "How long do refunds take?",
            "After the item is received and inspected, a refund takes 5–7 working days. Ask for refund status to check a sample order.",
            "how long.*refund|how long.*money back|refund policy"
        )
    );

    Optional<Entry> match(String query) {
        return ENTRIES.stream()
            .filter(e -> query.matches(".*(" + e.words() + ").*"))
            .findFirst();
    }
}
