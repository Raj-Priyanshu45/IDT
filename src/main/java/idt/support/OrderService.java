package idt.support;

import java.util.*;
import java.util.regex.*;
import org.springframework.boot.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class OrderService implements ApplicationRunner {

    record Product(String name, String terms, String detail) {}

    record OrderInfo(String id, String status, List<String> items, String delivery, String destination) {}

    private static final Pattern NUMBER = Pattern.compile("(?i)\\b(?:RL[- #]*)?(\\d{4})\\b");
    static final List<String> SAMPLES = List.of("RL-2048", "RL-2051", "RL-2060", "RL-2072");
    static final List<Product> PRODUCTS = List.of(
        new Product(
            "Canvas weekender",
            "weekenders?|travel bags?|canvas bags?",
            "A 28-litre cotton travel bag with an adjustable shoulder strap. Spot-clean with a damp cloth."
        ),
        new Product(
            "Stoneware mug set",
            "stoneware|mugs?",
            "Two 300 ml ceramic mugs. They can go in the microwave and dishwasher."
        ),
        new Product(
            "Cotton napkins",
            "napkins?",
            "Four washable cotton napkins, each 40 cm square. Machine-wash on a gentle cycle."
        ),
        new Product(
            "Reading lamp",
            "lamps?|desk lights?",
            "A dimmable LED desk lamp with a warm light setting and a USB power cable."
        )
    );
    final Orders orders;
    final Returns returns;

    OrderService(Orders orders, Returns returns) {
        this.orders = orders;
        this.returns = returns;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (orders.count() > 0) return;
        orders.saveAll(
            List.of(
                new ShopOrder(
                    "RL-2048",
                    "Out for delivery",
                    "Canvas weekender",
                    "Today, 2–6 pm",
                    "Demo address · Cedar Lane, Pune"
                ),
                new ShopOrder(
                    "RL-2051",
                    "Delivered",
                    "Stoneware mug set|Cotton napkins",
                    "Delivered three days ago",
                    "Demo address · Lake Road, Kochi"
                ),
                new ShopOrder(
                    "RL-2060",
                    "Processing",
                    "Reading lamp",
                    "Expected in 3–5 working days",
                    "Demo address · Park Street, Jaipur"
                ),
                new ShopOrder(
                    "RL-2072",
                    "Delivered",
                    "Cotton napkins",
                    "Delivered last week",
                    "Demo address · Market Road, Surat"
                )
            )
        );
        ReturnRequest seeded = new ReturnRequest();
        seeded.id = "RET-SAMPLE";
        seeded.orderRef = "RL-2072";
        seeded.item = "Cotton napkins";
        seeded.reason = "Changed my mind";
        seeded.status = "Refund issued to the original demo payment method";
        returns.save(seeded);
    }

    static String reference(String text) {
        Matcher m = NUMBER.matcher(text);
        return m.find() ? "RL-" + m.group(1) : null;
    }

    Optional<OrderInfo> lookup(String text) {
        String id = reference(text);
        return id == null
            ? Optional.empty()
            : orders
                  .findById(id)
                  .map(o ->
                      new OrderInfo(o.id, o.status, List.of(o.items.split("\\|")), o.delivery, o.destination)
                  );
    }

    String tracking(OrderInfo o) {
        return (
            o.id() +
            " · " +
            o.status() +
            "\nItems: " +
            String.join(", ", o.items()) +
            "\nDelivery: " +
            o.delivery() +
            "\n" +
            o.destination()
        );
    }

    @Transactional
    String cancel(String id) {
        ShopOrder o = orders.lockById(id).orElseThrow();
        if (!o.status.equals("Processing")) return (
            "This order is " + o.status.toLowerCase(Locale.ROOT) + " and cannot be cancelled."
        );
        o.status = "Cancelled";
        o.delivery = "Cancelled before dispatch";
        return "Order " + id + " has been cancelled before dispatch. A demo refund is pending.";
    }

    @Transactional
    String requestReturn(String id, String item, String reason) {
        ShopOrder o = orders.lockById(id).orElseThrow();
        if (
            !o.status.equals("Delivered") || !List.of(o.items.split("\\|")).contains(item)
        ) return "This item is not eligible for a return.";
        ReturnRequest r = returns.findByOrderRefAndItem(id, item).orElse(null);
        if (r != null) return "This item already has return " + r.id + ". " + r.status + ".";
        r = new ReturnRequest();
        r.id = "RET-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        r.orderRef = id;
        r.item = item;
        r.reason = reason;
        r.status = "Awaiting returned item";
        returns.save(r);
        return (
            "Return " +
            r.id +
            " created for " +
            item +
            ". Reason: " +
            reason +
            ". Refund status: awaiting the returned item. After inspection, allow 5–7 working days."
        );
    }

    String refund(OrderInfo info) {
        var list = returns.findByOrderRefOrderByIdAsc(info.id());
        if (!list.isEmpty()) return String.join(
            "\n",
            list
                .stream()
                .map(r -> r.item + " · " + r.id + " · " + r.status)
                .toList()
        );
        if (
            info.status().equals("Cancelled")
        ) return "Cancellation refund pending. Allow 5–7 working days for the original payment method.";
        return (
            "No return or refund is open for " +
            info.id() +
            ". Delivered items can be returned within 30 days."
        );
    }
}
