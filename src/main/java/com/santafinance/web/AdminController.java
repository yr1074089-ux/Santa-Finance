package com.santafinance.web;

import com.santafinance.dto.Dtos.*;
import com.santafinance.model.LoanProduct;
import com.santafinance.model.LoanStatus;
import com.santafinance.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {
    private final LoanService loans;
    private final ProductService products;
    private final AccountService accounts;
    private final ProfileService profiles;
    private final TicketService tickets;
    private final AnalyticsService analytics;

    @GetMapping("/stats")
    public Stats stats() { return loans.stats(); }

    @GetMapping("/analytics")
    public Analytics analytics() { return analytics.build(); }

    // applications
    @GetMapping("/applications")
    public List<ApplicationView> applications(@RequestParam(required = false) LoanStatus status) {
        return loans.all(status);
    }

    @PutMapping("/applications/{id}/decision")
    public ApplicationView decide(@PathVariable Long id, @Valid @RequestBody DecisionRequest r) {
        return loans.decide(id, r);
    }

    @PostMapping("/applications/{id}/disburse")
    public AccountView disburse(@PathVariable Long id) { return accounts.disburse(id); }

    // loan accounts
    @GetMapping("/accounts")
    public List<AccountView> accounts() { return accounts.all(); }

    // customers and KYC
    @GetMapping("/customers")
    public List<CustomerView> customers() { return profiles.customers(); }

    @PutMapping("/customers/{id}/kyc")
    public CustomerView kyc(@PathVariable Long id, @Valid @RequestBody KycDecision r) {
        return profiles.decideKyc(id, r);
    }

    // support tickets
    @GetMapping("/tickets")
    public List<TicketView> tickets() { return tickets.all(); }

    @PutMapping("/tickets/{id}")
    public TicketView respond(@PathVariable Long id, @Valid @RequestBody TicketUpdate r) {
        return tickets.respond(id, r);
    }

    // products
    @GetMapping("/products")
    public List<LoanProduct> allProducts() { return products.all(); }

    @PostMapping("/products")
    public LoanProduct create(@Valid @RequestBody ProductRequest r) { return products.create(r); }

    @PutMapping("/products/{id}")
    public LoanProduct update(@PathVariable Long id, @Valid @RequestBody ProductRequest r) {
        return products.update(id, r);
    }
}
