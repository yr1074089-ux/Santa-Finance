package com.santafinance.web;

import com.santafinance.dto.Dtos.*;
import com.santafinance.model.LoanDocument;
import com.santafinance.service.LoanService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class LoanController {
    private final LoanService loans;

    @PostMapping("/applications")
    public ApplicationView apply(Authentication auth, @Valid @RequestBody ApplyRequest r) {
        return loans.apply(auth.getName(), r);
    }

    @GetMapping("/applications/mine")
    public List<ApplicationView> mine(Authentication auth) { return loans.mine(auth.getName()); }

    @GetMapping("/applications/{id}")
    public ApplicationView one(Authentication auth, @PathVariable Long id) {
        return loans.get(id, auth.getName(), isAdmin(auth));
    }

    @PostMapping("/applications/{id}/documents")
    public ApplicationView upload(Authentication auth, @PathVariable Long id, @RequestParam("file") MultipartFile file) {
        return loans.addDocument(id, auth.getName(), file);
    }

    @GetMapping("/documents/{docId}")
    public ResponseEntity<Resource> download(Authentication auth, @PathVariable Long docId) {
        LoanDocument d = loans.document(docId, auth.getName(), isAdmin(auth));
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(d.getOriginalName()).build().toString())
                .body(loans.file(d));
    }

    static boolean isAdmin(Authentication auth) {
        return auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
}
