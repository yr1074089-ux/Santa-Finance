package com.santafinance.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Getter @Setter @NoArgsConstructor
public class Payment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false)
    private LoanAccount loanAccount;
    @Enumerated(EnumType.STRING)
    private PaymentType type;
    @Column(precision = 14, scale = 2)
    private BigDecimal amount;
    @Column(precision = 14, scale = 2)
    private BigDecimal principalPart;
    @Column(precision = 14, scale = 2)
    private BigDecimal interestPart;
    @Column(precision = 14, scale = 2)
    private BigDecimal charges;
    @Column(precision = 14, scale = 2)
    private BigDecimal balanceAfter;
    private String mode;
    private String reference;
    private String receiptNo;
    private LocalDate dueDate;
    private LocalDateTime paidAt = LocalDateTime.now();
}
