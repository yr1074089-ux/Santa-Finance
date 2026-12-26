package com.santafinance.web;

import com.santafinance.dto.Dtos.*;
import com.santafinance.service.AccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/accounts")
@RequiredArgsConstructor
public class AccountController {
    private final AccountService accounts;

    @GetMapping
    public List<AccountView> mine(Authentication auth) { return accounts.mine(auth.getName()); }

    @GetMapping("/{id}")
    public AccountView one(Authentication auth, @PathVariable Long id) {
        return accounts.get(id, auth.getName(), LoanController.isAdmin(auth));
    }

    @GetMapping("/{id}/schedule")
    public List<ScheduleRow> schedule(Authentication auth, @PathVariable Long id) {
        return accounts.schedule(id, auth.getName(), LoanController.isAdmin(auth));
    }

    @GetMapping("/{id}/payments")
    public List<PaymentView> payments(Authentication auth, @PathVariable Long id) {
        return accounts.history(id, auth.getName(), LoanController.isAdmin(auth));
    }

    @PostMapping("/{id}/pay")
    public AccountView pay(Authentication auth, @PathVariable Long id, @Valid @RequestBody PayRequest r) {
        return accounts.payEmi(id, auth.getName(), r.mode());
    }

    @PostMapping("/{id}/prepay")
    public AccountView prepay(Authentication auth, @PathVariable Long id, @Valid @RequestBody PayRequest r) {
        return accounts.prepay(id, auth.getName(), r);
    }

    @GetMapping("/{id}/foreclosure-quote")
    public ForeclosureQuote quote(Authentication auth, @PathVariable Long id) {
        return accounts.quote(id, auth.getName(), LoanController.isAdmin(auth));
    }

    @PostMapping("/{id}/foreclose")
    public AccountView foreclose(Authentication auth, @PathVariable Long id, @Valid @RequestBody PayRequest r) {
        return accounts.foreclose(id, auth.getName(), r.mode());
    }

    @PostMapping("/{id}/autodebit")
    public AccountView autoDebit(Authentication auth, @PathVariable Long id) {
        return accounts.toggleAutoDebit(id, auth.getName());
    }
}
