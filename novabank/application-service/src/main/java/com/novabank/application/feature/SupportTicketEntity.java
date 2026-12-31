package com.novabank.application.feature;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "support_tickets", schema = "application")
public class SupportTicketEntity {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 160)
    private String subject;

    @Column(nullable = false, length = 60)
    private String category;

    @Column(nullable = false, length = 2000)
    private String message;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "admin_reply", length = 2000)
    private String adminReply;

    @Column(name = "replied_by")
    private UUID repliedBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected SupportTicketEntity() {
    }

    public SupportTicketEntity(UUID id, UUID userId, String subject, String category, String message, Instant now) {
        this.id = id;
        this.userId = userId;
        this.subject = subject;
        this.category = category;
        this.message = message;
        this.status = "OPEN";
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getSubject() { return subject; }
    public String getCategory() { return category; }
    public String getMessage() { return message; }
    public String getStatus() { return status; }
    public String getAdminReply() { return adminReply; }
    public UUID getRepliedBy() { return repliedBy; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void reply(String adminReply, UUID adminId, boolean close, Instant now) {
        this.adminReply = adminReply;
        this.repliedBy = adminId;
        this.status = close ? "CLOSED" : "REPLIED";
        this.updatedAt = now;
    }
}
