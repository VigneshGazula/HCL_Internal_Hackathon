package com.novabank.application.feature;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "document_submissions", schema = "application")
public class DocumentSubmissionEntity {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "doc_type", nullable = false, length = 60)
    private String docType;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(name = "file_name", length = 180)
    private String fileName;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "admin_note", length = 500)
    private String adminNote;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    protected DocumentSubmissionEntity() {
    }

    public DocumentSubmissionEntity(UUID id, UUID applicationId, UUID userId, String docType,
                                    String description, String fileName, Instant createdAt) {
        this.id = id;
        this.applicationId = applicationId;
        this.userId = userId;
        this.docType = docType;
        this.description = description;
        this.fileName = fileName;
        this.status = "PENDING";
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public UUID getUserId() { return userId; }
    public String getDocType() { return docType; }
    public String getDescription() { return description; }
    public String getFileName() { return fileName; }
    public String getStatus() { return status; }
    public String getAdminNote() { return adminNote; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getReviewedAt() { return reviewedAt; }

    public void review(boolean approved, String adminNote, Instant now) {
        this.status = approved ? "APPROVED" : "REJECTED";
        this.adminNote = adminNote;
        this.reviewedAt = now;
    }
}
