package com.santafinance.service;

import com.santafinance.dto.Dtos.*;
import com.santafinance.model.Ticket;
import com.santafinance.model.TicketStatus;
import com.santafinance.model.User;
import com.santafinance.repo.TicketRepository;
import com.santafinance.repo.UserRepository;
import com.santafinance.web.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TicketService {
    private final TicketRepository tickets;
    private final UserRepository users;

    @Transactional
    public TicketView raise(String email, TicketRequest r) {
        User u = users.findByEmail(email).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sign in again"));
        Ticket t = new Ticket();
        t.setUser(u);
        t.setCategory(r.category());
        t.setSubject(r.subject().trim());
        t.setDescription(r.description().trim());
        tickets.save(t);
        t.setTicketNo("SR" + LocalDate.now().getYear() + String.format("%06d", t.getId()));
        return view(t);
    }

    @Transactional(readOnly = true)
    public List<TicketView> mine(String email) {
        User u = users.findByEmail(email).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sign in again"));
        return tickets.findByUserIdOrderByCreatedAtDesc(u.getId()).stream().map(this::view).toList();
    }

    @Transactional(readOnly = true)
    public List<TicketView> all() {
        return tickets.findAllByOrderByCreatedAtDesc().stream().map(this::view).toList();
    }

    @Transactional
    public TicketView respond(Long id, TicketUpdate r) {
        Ticket t = tickets.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Ticket not found"));
        if (r.status() == TicketStatus.RESOLVED && (r.response() == null || r.response().isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Add a response before resolving the ticket");
        }
        t.setStatus(r.status());
        t.setResponse(r.response());
        t.setUpdatedAt(LocalDateTime.now());
        return view(t);
    }

    private TicketView view(Ticket t) {
        return new TicketView(t.getId(), t.getTicketNo(), t.getCategory(), t.getSubject(), t.getDescription(),
                t.getStatus(), t.getResponse(), t.getUser().getFullName(), t.getUser().getEmail(),
                t.getCreatedAt(), t.getUpdatedAt());
    }
}
