package com.santafinance;

import com.santafinance.dto.Dtos.EmiResponse;
import com.santafinance.service.EmiCalculator;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.assertEquals;

class EmiCalculatorTest {
    @Test
    void emiForOneLakhAtTwelvePercentOverTwelveMonths() {
        EmiResponse r = EmiCalculator.calculate(new BigDecimal("100000"), new BigDecimal("12"), 12);
        assertEquals(new BigDecimal("8884.88"), r.emi());
    }

    @Test
    void zeroInterestSplitsEvenly() {
        EmiResponse r = EmiCalculator.calculate(new BigDecimal("120000"), BigDecimal.ZERO, 12);
        assertEquals(new BigDecimal("10000.00"), r.emi());
    }
}
