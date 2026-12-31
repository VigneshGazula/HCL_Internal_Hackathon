package com.novabank.application.feature;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
public class SupportTicketController {

    private final SupportTicketRepository ticketRepository;
    private final NotificationService notificationService;

    public SupportTicketController(SupportTicketRepository ticketRepository, NotificationService notificationService) {
        this.ticketRepository = ticketRepository;
        this.notificationService = notificationService;
    }

    public record CreateTicketRequest(
            @NotBlank @Size(max = 160) String subject,
            @NotBlank @Size(max = 60) String category,
            @NotBlank @Size(max = 2000) String message
    ) {}

    public record ReplyTicketRequest(
            @NotBlank @Size(max = 2000) String reply,
            boolean close
    ) {}

    @PostMapping("/api/v1/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    public SupportTicketEntity create(@AuthenticationPrincipal Jwt jwt, @RequestBody CreateTicketRequest req) {
        UUID userId = UUID.fromString(jwt.getSubject());
        SupportTicketEntity ticket = ticketRepository.save(new SupportTicketEntity(
                UUID.randomUUID(), userId, req.subject().trim(), req.category().trim(), req.message().trim(), Instant.now()
        ));
        notificationService.createAndDispatch(userId, null, "SUPPORT",
                "Support Ticket Opened", "We received your ticket: " + ticket.getSubject(), false);
        return ticket;
    }

    @GetMapping("/api/v1/tickets")
    public List<SupportTicketEntity> myTickets(@AuthenticationPrincipal Jwt jwt) {
        return ticketRepository.findByUserIdOrderByCreatedAtDesc(UUID.fromString(jwt.getSubject()));
    }

    @GetMapping("/api/v1/admin/tickets")
    @PreAuthorize("hasRole('ADMIN')")
    public List<SupportTicketEntity> allTickets() {
        return ticketRepository.findAllByOrderByCreatedAtDesc();
    }

    @PostMapping("/api/v1/admin/tickets/{ticketId}/reply")
    @PreAuthorize("hasRole('ADMIN')")
    public SupportTicketEntity reply(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID ticketId,
            @RequestBody ReplyTicketRequest req
    ) {
        SupportTicketEntity ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new IllegalArgumentException("Ticket not found"));
        ticket.reply(req.reply().trim(), UUID.fromString(jwt.getSubject()), req.close(), Instant.now());
        ticketRepository.save(ticket);
        notificationService.createAndDispatch(ticket.getUserId(), null, "SUPPORT",
                "Support Ticket Updated", "NovaBank replied to: " + ticket.getSubject(), true);
        return ticket;
    }
}
