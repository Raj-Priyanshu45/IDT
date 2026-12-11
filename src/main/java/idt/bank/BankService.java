package idt.bank;

import java.math.*;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BankService implements ApplicationRunner {

    private final Accounts accounts;
    private final People people;
    private final Ledger ledger;
    private final Challenges challenges;
    private final SecureRandom random = new SecureRandom();

    BankService(Accounts accounts, People people, Ledger ledger, Challenges challenges) {
        this.accounts = accounts;
        this.people = people;
        this.ledger = ledger;
        this.challenges = challenges;
    }

    public record Draft(
        String kind,
        Long beneficiaryId,
        String reference,
        BigDecimal amount,
        String description,
        String pin
    ) {}

    public record Code(String id, String demoOtp, Instant expiresAt) {}

    public record Overview(
        String holder,
        String accountRef,
        BigDecimal balance,
        List<Beneficiary> beneficiaries,
        List<Payment> transactions
    ) {}

    public record NewPerson(String name, String accountRef) {}

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (accounts.existsById(1L)) return;
        accounts.save(new Account(new BigDecimal("12450.00")));
        people.saveAll(
            List.of(new Beneficiary("Meera Rao", "SA-4567"), new Beneficiary("Ravi Kumar", "SA-8520"))
        );
        Instant now = Instant.now();
        ledger.saveAll(
            List.of(
                new Payment(
                    "SA-OPEN-01",
                    "DEPOSIT",
                    "CREDIT",
                    "Village Co-op",
                    "SA-1001",
                    "Harvest payment",
                    new BigDecimal("15000"),
                    new BigDecimal("15000"),
                    now.minusSeconds(4 * 86400)
                ),
                new Payment(
                    "SA-OPEN-02",
                    "TRANSFER",
                    "DEBIT",
                    "Meera Rao",
                    "SA-4567",
                    "Household supplies",
                    new BigDecimal("2100"),
                    new BigDecimal("12900"),
                    now.minusSeconds(2 * 86400)
                ),
                new Payment(
                    "SA-OPEN-03",
                    "ELECTRICITY",
                    "DEBIT",
                    "Electricity board",
                    "ELE-2001",
                    "Monthly bill",
                    new BigDecimal("450"),
                    new BigDecimal("12450"),
                    now.minusSeconds(86400)
                )
            )
        );
    }

    @Transactional(readOnly = true)
    public Overview overview() {
        return new Overview(
            "Asha Devi",
            "SA-2481",
            accounts.findById(1L).orElseThrow().balance,
            people.findAllByOrderByNameAsc(),
            ledger.findAllByOrderByCreatedAtDesc()
        );
    }

    @Transactional(readOnly = true)
    public BigDecimal balance() {
        return accounts.findById(1L).orElseThrow().balance;
    }

    public List<Beneficiary> beneficiaries() {
        return people.findAllByOrderByNameAsc();
    }

    public List<Payment> history() {
        return ledger.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public Beneficiary add(NewPerson input) {
        accounts.lockDemoAccount();
        String name = clean(input.name()),
            ref = clean(input.accountRef()).toUpperCase(Locale.ROOT);
        if (name.length() < 2 || name.length() > 60) throw new BankError(
            "NAME",
            "Enter a name between 2 and 60 characters."
        );
        if (!ref.matches("SA-[0-9]{4}") || ref.equals("SA-2481")) throw new BankError(
            "REF",
            "Use a different practice account in the form SA-1234."
        );
        if (people.existsByAccountRef(ref)) throw new BankError(
            "DUPLICATE",
            "This practice account is already saved.",
            409
        );
        return people.save(new Beneficiary(name, ref));
    }

    @Transactional
    public void remove(long id) {
        accounts.lockDemoAccount();
        people.delete(
            people
                .findById(id)
                .orElseThrow(() -> new BankError("PERSON", "Recipient could not be found.", 404))
        );
    }

    private static String clean(String value) {
        return value == null ? "" : value.strip();
    }

    private static void enough(Account account, BigDecimal amount) {
        if (amount.compareTo(account.balance) > 0) throw new BankError(
            "FUNDS",
            "The amount exceeds your available balance."
        );
    }

    @Transactional
    public Code prepare(String sessionId, Draft draft) {
        if (!"1234".equals(draft.pin())) throw new BankError(
            "PIN",
            "Enter the practice PIN shown on screen."
        );
        BigDecimal amount = draft.amount();
        if (
            amount == null || amount.signum() <= 0 || amount.stripTrailingZeros().scale() > 2
        ) throw new BankError("AMOUNT", "Enter an amount above zero with at most two decimal places.");
        enough(accounts.lockDemoAccount(), amount);
        String kind = clean(draft.kind()),
            ref = clean(draft.reference()).toUpperCase(Locale.ROOT);
        String name;
        if (kind.equals("TRANSFER")) {
            if (draft.beneficiaryId() == null) throw new BankError("PERSON", "Choose a saved recipient.");
            Beneficiary person = people
                .findById(draft.beneficiaryId())
                .orElseThrow(() -> new BankError("PERSON", "Choose a saved recipient."));
            ref = person.accountRef;
            name = person.name;
        } else {
            String prefix = switch (kind) {
                case "RECHARGE" -> "MOB";
                case "ELECTRICITY" -> "ELE";
                case "WATER" -> "WAT";
                default -> throw new BankError("KIND", "Choose an available service.");
            };
            if (!ref.matches(prefix + "-[0-9]{4}")) throw new BankError(
                "SERVICE_REF",
                "Use the practice reference shown on screen."
            );
            name = switch (kind) {
                case "RECHARGE" -> "Mobile recharge";
                case "WATER" -> "Water board";
                default -> "Electricity board";
            };
        }
        String note = clean(draft.description());
        if (note.length() > 160) throw new BankError("NOTE", "Keep the note within 160 characters.");
        PaymentChallenge c = new PaymentChallenge();
        c.id = "SA-" + UUID.randomUUID();
        c.sessionId = sessionId;
        c.kind = kind;
        c.accountRef = ref;
        c.recipient = name;
        c.amount = amount.setScale(2);
        c.description = note;
        c.expiresAt = Instant.now().plusSeconds(300);
        c.otp = Integer.toString(100000 + random.nextInt(900000));
        challenges.save(c);
        return new Code(c.id, c.otp, c.expiresAt);
    }

    @Transactional
    public Payment confirm(String sessionId, String id, String otp) {
        Account account = accounts.lockDemoAccount();
        PaymentChallenge c = challenges
            .findById(id)
            .filter(x -> x.sessionId.equals(sessionId))
            .orElseThrow(() -> new BankError("EXPIRED", "Start a new payment to get a practice code.", 404));
        if (!c.otp.equals(otp)) throw new BankError("OTP", "The code does not match the practice code.");
        // A retry after a lost response must return the original receipt.
        Optional<Payment> paid = ledger.findById(id);
        if (paid.isPresent()) return paid.get();
        if (Instant.now().isAfter(c.expiresAt)) throw new BankError(
            "EXPIRED",
            "This code expired. Start a new payment."
        );
        enough(account, c.amount);
        account.balance = account.balance.subtract(c.amount);
        return ledger.save(
            new Payment(
                c.id,
                c.kind,
                "DEBIT",
                c.recipient,
                c.accountRef,
                c.description,
                c.amount,
                account.balance,
                Instant.now()
            )
        );
    }

    public Payment receipt(String id) {
        return ledger
            .findById(id)
            .orElseThrow(() -> new BankError("RECEIPT", "Receipt could not be found.", 404));
    }
}
