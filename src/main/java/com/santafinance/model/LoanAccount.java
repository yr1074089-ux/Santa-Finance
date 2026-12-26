package com.santafinance.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor
public class LoanAccount {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String accountNo;
    @OneToOne(optional = false)
    private LoanApplication application;
    @ManyToOne(optional = false)
    private User user;
    @ManyToOne(optional = false)
    private LoanProduct product;
    @Column(precision = 14, scale = 2)
    private BigDecimal principal;
    @Column(precision = 5, scale = 2)
    private BigDecimal interestRate;
    private int tenureMonths;
    @Column(precision = 14, scale = 2)
    private BigDecimal emi;
    @Column(precision = 14, scale = 2)
    private BigDecimal outstanding;
    @Enumerated(EnumType.STRING)
    private AccountStatus status = AccountStatus.ACTIVE;
    private LocalDate disbursedOn;
    private LocalDate nextDueDate;
    private int emisPaid;
    private boolean autoDebit;
    private LocalDate closedOn;
}
