package com.santafinance.web;

import com.santafinance.dto.Dtos.EmiResponse;
import com.santafinance.model.LoanProduct;
import com.santafinance.service.EmiCalculator;
import com.santafinance.service.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ProductController {
    private final ProductService products;

    @GetMapping("/products")
    public List<LoanProduct> list() { return products.active(); }

    @GetMapping("/products/{id}")
    public LoanProduct one(@PathVariable Long id) { return products.get(id); }

    @GetMapping("/emi")
    public EmiResponse emi(@RequestParam BigDecimal amount, @RequestParam BigDecimal rate, @RequestParam int months) {
        if (amount.signum() <= 0 || rate.signum() < 0 || months < 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid amount, rate and tenure");
        }
        return EmiCalculator.calculate(amount, rate, months);
    }
}
