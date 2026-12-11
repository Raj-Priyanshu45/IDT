package idt.bank;

import static org.assertj.core.api.Assertions.*;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:banktest")
@Transactional
class BankServiceTest {

    @Autowired
    BankService bank;

    BankService.Draft draft(String amount) {
        return new BankService.Draft(
            "TRANSFER",
            bank.overview().beneficiaries().getFirst().id,
            null,
            new BigDecimal(amount),
            "Practice",
            "1234"
        );
    }

    @Test
    void transferDebitsOnceAndCreatesReceipt() {
        var before = bank.overview();
        var code = bank.prepare("demo", draft("125.50"));
        var payment = bank.confirm("demo", code.id(), code.demoOtp());
        assertThat(bank.confirm("demo", code.id(), code.demoOtp()).id).isEqualTo(payment.id);
        assertThat(bank.overview().balance()).isEqualByComparingTo(
            before.balance().subtract(new BigDecimal("125.50"))
        );
        assertThat(bank.overview().transactions()).hasSize(before.transactions().size() + 1);
    }

    @Test
    void rejectsInsufficientFunds() {
        var before = bank.overview();
        assertThatThrownBy(() -> bank.prepare("demo", draft("99999"))).isInstanceOf(BankError.class);
        assertThat(bank.overview().transactions()).hasSize(before.transactions().size());
        assertThat(bank.overview().balance()).isEqualByComparingTo(before.balance());
    }

    @ParameterizedTest
    @ValueSource(strings = { "0", "-1", "0.001" })
    void rejectsInvalidAmounts(String amount) {
        var before = bank.overview();
        assertThatThrownBy(() -> bank.prepare("demo", draft(amount))).isInstanceOf(BankError.class);
        assertThat(bank.overview().transactions()).hasSize(before.transactions().size());
    }

    @Test
    void wrongOtpLeavesLedgerIntact() {
        var before = bank.overview();
        var code = bank.prepare("demo", draft("50"));
        assertThatThrownBy(() -> bank.confirm("demo", code.id(), "wrong")).isInstanceOf(BankError.class);
        assertThat(bank.overview().balance()).isEqualByComparingTo(before.balance());
        assertThat(bank.overview().transactions()).hasSize(before.transactions().size());
    }
}
