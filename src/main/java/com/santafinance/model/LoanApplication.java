package com.santafinance.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter @Setter @NoArgsConstructor
public class LoanApplication {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String refNo;
    @ManyToOne(optional = false)
    private User user;
    @ManyToOne(optional = false)
    private LoanProduct product;
    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;
    private int tenureMonths;
    @Column(precision = 5, scale = 2)
    private BigDecimal interestRate;
    @Column(precision = 14, scale = 2)
    private BigDecimal emi;
    private String purpose;
    @Column(precision = 14, scale = 2)
    private BigDecimal monthlyIncome;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private LoanStatus status = LoanStatus.SUBMITTED;
    @Column(length = 500)
    private String remarks;
    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();
}
