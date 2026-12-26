package com.santafinance.web;

import com.santafinance.dto.Dtos.*;
import com.santafinance.model.Branch;
import com.santafinance.repo.BranchRepository;
import com.santafinance.service.TicketService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SupportController {
    private final TicketService tickets;
    private final BranchRepository branches;

    @PostMapping("/tickets")
    public TicketView raise(Authentication auth, @Valid @RequestBody TicketRequest r) {
        return tickets.raise(auth.getName(), r);
    }

    @GetMapping("/tickets/mine")
    public List<TicketView> mine(Authentication auth) { return tickets.mine(auth.getName()); }

    @GetMapping("/branches")
    public List<Branch> branches(@RequestParam(required = false, defaultValue = "") String q) {
        String term = q.trim();
        return term.isEmpty() ? branches.findAll() : branches.search(term);
    }
}
