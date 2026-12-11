package idt.bank;

import jakarta.persistence.*;

@Entity
public class Beneficiary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, length = 60)
    public String name;

    @Column(nullable = false, unique = true)
    public String accountRef;

    protected Beneficiary() {}

    Beneficiary(String name, String ref) {
        this.name = name;
        this.accountRef = ref;
    }
}
