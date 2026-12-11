package idt.bank;

import jakarta.persistence.LockModeType;
import java.util.List;
import org.springframework.data.jpa.repository.*;

interface Accounts extends JpaRepository<Account, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Account a where a.id=1")
    Account lockDemoAccount();
}

interface People extends JpaRepository<Beneficiary, Long> {
    List<Beneficiary> findAllByOrderByNameAsc();
    boolean existsByAccountRef(String ref);
}

interface Ledger extends JpaRepository<Payment, String> {
    List<Payment> findAllByOrderByCreatedAtDesc();
}

interface Challenges extends JpaRepository<PaymentChallenge, String> {}
