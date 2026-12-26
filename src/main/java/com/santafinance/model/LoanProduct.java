package com.santafinance.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;

@Entity
@Getter @Setter @NoArgsConstructor
public class LoanProduct {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private String name;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private LoanType type;
    @Column(length = 500)
    private String description;
    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal minAmount;
    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal maxAmount;
    private int minTenureMonths;
    private int maxTenureMonths;
    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal interestRate;
    private boolean active = true;

    // one item per line
    @Column(length = 1000)
    private String features;
    @Column(length = 1000)
    private String eligibility;
    @Column(length = 1000)
    private String documentsRequired;
    @Column(precision = 5, scale = 2)
    private BigDecimal processingFeePercent;
    @Column(precision = 5, scale = 2)
    private BigDecimal prepaymentChargePercent;
}
