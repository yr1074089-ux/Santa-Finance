package com.santafinance.service;

import com.santafinance.dto.Dtos.EmiResponse;
import java.math.BigDecimal;
import java.math.RoundingMode;

public final class EmiCalculator {
    private EmiCalculator() {}

    public static EmiResponse calculate(BigDecimal principal, BigDecimal annualRatePercent, int months) {
        double p = principal.doubleValue();
        double r = annualRatePercent.doubleValue() / 12 / 100;
        double emi;
        if (r == 0) {
            emi = p / months;
        } else {
            double f = Math.pow(1 + r, months);
            emi = p * r * f / (f - 1);
        }
        BigDecimal e = BigDecimal.valueOf(emi).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = e.multiply(BigDecimal.valueOf(months));
        return new EmiResponse(e, total, total.subtract(principal).setScale(2, RoundingMode.HALF_UP));
    }
}
